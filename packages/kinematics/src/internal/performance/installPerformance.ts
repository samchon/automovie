import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerRequest as Request,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionPerformance as Performance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePreparationHost,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { installReplay } from "../playback/installReplay";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { IPerformanceTiming } from "./IPerformanceTiming";
import { bindPerformance } from "./bindPerformance";
import { branchPerformance } from "./branchPerformance";
import { readCueTracks } from "./readCueTracks";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { reportPerformanceFailure } from "./reportPerformanceFailure";
import { prepareSnapshot } from "./prepareSnapshot";
import type { ICallList } from "./ICallList";
import type { IClockFacts } from "./IClockFacts";
import { clockSources } from "./clockSources";
import { interceptPrefix } from "./interceptPrefix";
import { retainedPropsOf } from "./retainedProps";
import { preparationSpan } from "./preparationSpan";
import { prepareClockFacts } from "./prepareClockFacts";
import { readCalls } from "./readCalls";
import { observeStepOver } from "../human-step-over/observeStepOver";
import { rigsOf } from "./retainedRigs";
import { readTiming } from "./readTiming";
import { diagnoseActions } from "./diagnoseActions";
import type { registerPhaseClock } from "./registerPhaseClock";
import { resolveInstant } from "./resolveInstant";
import type { IScheduleFinding } from "./IScheduleFinding";
import { selectWindow } from "./selectWindow";

type Selection = IAutoMovieCompilerSelection<"performance">;
type Schedule = Omit<IPerformanceTiming, "tracks" | "humans" | "entities">;
type Timing = IAutoMovieResult<Schedule, IAutoMovieCompilerFinding, Schedule | null>;
type Methods = Pick<Motion, "stepOver" | "extent" | "instant" | "eventWindow" | "diagnose" | "branch" |
  "playbackWindow" | "shapeWindow"> & {
    prepare(source: Reader.ISource, demand?: Reader.IRequest, recording?: boolean): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, null>;
    diagnostic: Motion["prepare"];
  };

function select(source: string | Performance | Selection): Selection {
  return typeof source === "string" ? { target: "performance", id: source }
    : "type" in source ? { target: "performance", id: source.id } : source;
}

function windowDemand(window: Reader.IWindow, display: boolean): Reader.IRequest {
  const { performer, interval, joints } = window;
  return { performers: [performer], interval,
    frames: joints?.map((name) => ({ type: "joint", performer, path: [name] })),
    ...(display ? { shapes: [performer], display: [performer] } : {}),
  };
}

export function installPerformance(
  registry: Registry,
  clock: ReturnType<typeof registerPhaseClock>,
): (request: Request) => Methods {
  const replay = installReplay(registry);
  const calls = registry.register<Selection, ICallList, string, "content">({
    name: "motion.calls", keying: "content",
    execute: (context, { input }) => readCalls(context, input),
  });
  const sources = registry.register<Selection, ReturnType<typeof clockSources>, string, "content">({
    name: "motion.clockSources", keying: "content",
    execute(context, key) {
      const list = calls(context, key);
      return list.success ? { success: true, value: clockSources(context, key.input, list.value) } : list;
    },
  });
  const launchSnapshot = registry.register<{
    selection: Selection; facts: IClockFacts;
  }, IPerformanceSnapshot, string, "content">({
    name: "motion.launchSnapshot", keying: "content",
    execute(context, { input: { selection, facts } }) {
      const key = { type: "content" as const, input: selection };
      const list = calls(context, key);
      if (!list.success) return list;
      const source = sources(context, key);
      if (!source.success) return source;
      const before = interceptPrefix(list.value, source.value.catches, facts.releases);
      if (!before.success) return before;
      const performers = [...new Set(before.value.calls.map((call) => call.performer))];
      return prepareSnapshot(context, selection, clock, { performers }, facts, before.value, true);
    },
  });
  function products(scope: Request, selection: Selection) {
    const result = scope.run<ReturnType<typeof clockSources> | null, string>({ selection }, (context) => {
      const root = context.member("performance", selection.id, selection.scope);
      if (!root || !root.child("performers")!.child(0)) return { success: true, value: null };
      return sources(context, { type: "content", input: selection });
    });
    if (!result.success) return result;
    if (result.value === null) return { success: true as const, value: null };
    const facts = prepareClockFacts(scope, result.value);
    const { catches } = result.value;
    if (!facts.success) return reportPerformanceFailure(scope, selection, facts);
    if (!catches.length) return facts;
    let known: IClockFacts = facts.value;
    let missing = catches.length;
    for (;;) {
      const prefix = scope.run({ selection }, (context) =>
        launchSnapshot(context, { type: "content", input: { selection, facts: known } }));
      if (!prefix.success) return prefix;
      const performers = prefix.value.performers.map((actor) => actor.id);
      const bound = preparationSpan("catchBinding", selection.id, () => bindPerformance(scope, prefix.value, { performers }));
      if (!bound.success) return reportPerformanceFailure(scope, selection, { ...bound, value: null });
      const receipts = retainedPropsOf(bound.value)?.releases;
      const releases: NonNullable<IClockFacts["releases"]>[number][] = [];
      const { timing } = prefix.value;
      const names = new Map(timing.calls.map((item) => [
        JSON.stringify([timing.performers[item.index], item.ordinal]), item.action,
      ]));
      for (const event of bound.value.interactions) {
        const path = receipts?.get(event.id);
        if (!path || event.kind !== "release") continue;
        const action = names.get(JSON.stringify([event.actor, event.actionIndex]));
        if (action !== undefined) releases.push({ action, event, launch: path.launch });
      }
      const waiting = catches.filter(({ part: { props: { against, prop } } }) =>
        !releases.some(({ event, action }) => action === against.action &&
          event.actor === against.performer && event.object === prop));
      if (!waiting.length) return { success: true as const, value: { ...facts.value, releases } };
      if (waiting.length >= missing) return reportPerformanceFailure(scope, selection,
        motionFailure("motion.intercept", "timing", waiting[0]!.action, "an independent launch",
          "No further launch can be established before the remaining catches.", ["against"]));
      missing = waiting.length;
      known = { ...facts.value, releases };
    }
  }
  const snapshot = registry.register<{
    selection: Selection; demand: Reader.IRequest; facts: IClockFacts | null;
  }, IPerformanceSnapshot, string, "content">({
    name: "motion.performance", keying: "content",
    execute(context, { input }) {
      if (input.facts === null) return prepareSnapshot(context, input.selection, clock, input.demand);
      const list = calls(context, { type: "content", input: input.selection });
      return list.success ? prepareSnapshot(context, input.selection, clock, input.demand, input.facts, list.value) : list;
    },
  });
  // Keep only the public clock rows. The request publishes relative findings
  // against the current source locations even when placement is reused.
  const schedule = registry.register<{
    selection: Selection; facts: IClockFacts; diagnose: boolean;
  }, IAutoMovieResult<Schedule, Registry.IRelative<string>, Schedule | null>, string, "content">({
    name: "motion.schedule", keying: "content",
    execute(context, { input: { selection, facts, diagnose } }) {
      const list = calls(context, { type: "content", input: selection });
      if (!list.success) return list;
      const report = readTiming(context, selection, clock, facts, list.value, diagnose);
      if (!report.success && !report.value) return { ...report, value: null };
      const { actions, calls: entries, performers, interval, cues, interactions, events } = report.value!;
      const value = { actions, calls: entries, performers, interval, cues, interactions, events };
      return { success: true, value: { ...report, value } };
    },
  });
  return (request) => {
    function timing(source: Reader.ISource, diagnose = false): Timing {
      if (typeof source !== "string" && "read" in source) {
        const opening = source.read({ filmSecond: source.interval.start });
        if (!opening.success) return opening;
        return { success: true, value: {
          interval: source.interval, calls: [], performers: opening.value.performers.map((row) => row.id),
          actions: source.actions, cues: source.cues, interactions: source.interactions, events: source.events,
        } };
      }
      const selection: Selection = select(source);
      const scope = typeof source !== "string" && "type" in source ? request.with(source) : request;
      const facts = products(scope, selection);
      if (!facts.success) return facts;
      return scope.run<Schedule, string, Schedule | null>({ selection }, (context) => {
        if (facts.value === null) return readTiming(context, selection, clock, undefined, undefined, diagnose);
        const result = schedule(context, { type: "content", input: { selection, facts: facts.value, diagnose } });
        return result.success ? result.value : result;
      });
    }
    function build(
      source: Reader.ISource, demand: Reader.IRequest = {}, recording: boolean = false,
      notes?: Motion.IPlacedError[],
    ): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, Reader | null> {
      if (typeof source !== "string" && "read" in source) return selectWindow(source, demand);
      const selection: Selection = select(source);
      const scope: Request = typeof source !== "string" && "type" in source ? request.with(source) : request;
      const facts = products(scope, selection);
      if (!facts.success) return facts;
      const result = scope.run({ selection }, (context) =>
        snapshot(context, { type: "content", input: { selection, demand, facts: facts.value } }));
      // Relative schedule findings acquire their public location only after the query.
      if (!result.success) return { ...result, errors: result.errors.map((error:
        IAutoMovieCompilerFinding & Pick<IScheduleFinding, "act" | "performer" | "instance" | "filmTime">) =>
        error.act !== undefined && error.performer !== undefined
          ? { ...error, location: { subject: error.performer, act: error.act,
            instance: error.instance, filmTime: error.filmTime, ...error.location } }
          : error) };
      const bound = preparationSpan("performanceBinding", selection.id, () =>
        bindPerformance(scope, result.value, demand, recording, replay, notes));
      return bound.success ? bound : reportPerformanceFailure(scope, selection, bound);
    }
    const prepare: Methods["prepare"] = (source, demand, recording) => {
      const result = build(source, demand, recording);
      return result.success ? result : { ...result, value: null };
    };
    return {
      prepare,
      stepOver(reader, { subject, action, occurrence, rate }) {
        const steps = rigsOf(reader)?.get(subject)?.steps?.filter((item) => {
          const row = item.action;
          if (row.action !== action || row.interval.end < reader.interval.start ||
              row.interval.start > reader.interval.end) return false;
          if (!occurrence) return true;
          const actual = row.occurrence;
          return actual.root === occurrence.root && actual.path.length === occurrence.path.length &&
            actual.path.every((name, i) => name === occurrence.path[i]) &&
            actual.iterations.length === occurrence.iterations.length &&
            actual.iterations.every((index, i) => index === occurrence.iterations[i]);
        });
        if (steps?.length !== 1) return motionFailure("motion.stepOver", "reference", action,
          "one retained crossing", "The requested step is absent or ambiguous.");
        return observeStepOver(reader, subject, steps[0]!.action, steps[0]!.clock, rate);
      },
      branch(source, edit) {
        const original = prepare(source);
        if (!original.success) return original;
        const scope = typeof source !== "string" && "type" in source ? request.with(source) : request;
        return branchPerformance(scope, clock, original.value, edit);
      },
      diagnostic(source, demand) {
        const notes: Motion.IPlacedError[] = [];
        const result = build(source, demand, false, notes);
        const motionErrors = notes.filter((note) => note.severity === "error");
        const motionWarnings = notes.filter((note) => note.severity !== "error");
        const warned = motionWarnings.length
          ? { warnings: [...(result.warnings ?? []), ...motionWarnings] as readonly Motion.IFinding[] } : {};
        if (motionErrors.length) {
          const combined: readonly Motion.IFinding[] = [
            ...motionErrors,
            ...(result.success ? [] : result.errors),
          ];
          return { success: false, value: result.value, errors: combined, ...warned };
        }
        if (!result.success && typeof source !== "string" && "type" in source) {
          const anchors: Motion.IPlacedError[] = [];
          const instances = new Map<number, number[]>();
          for (const error of result.errors) {
            const [group, rawActor, field, rawAction, key] = error.segments;
            const i = Number(rawActor);
            const j = Number(rawAction);
            if (error.kind !== "duplicate" || group !== "performers" || field !== "actions" ||
                !Number.isInteger(i) || !Number.isInteger(j) || key !== "id" || error.segments.length !== 5)
              continue;
            const actor = source.performers[i];
            if (!actor) continue;
            const authored = actor.actions[j];
            if (!authored) continue;
            let ordinals = instances.get(i);
            if (!ordinals) {
              const counts = new Map<string, number>();
              ordinals = actor.actions.map(({ program }) => {
                const count = (counts.get(program.id) ?? 0) + 1;
                counts.set(program.id, count);
                return count;
              });
              instances.set(i, ordinals);
            }
            anchors.push({ ...error, domain: "motion", kind: "parameter", performer: actor.id,
              act: authored.program.id, instance: ordinals[j]!,
              axis: "anchor", feasible: null, fix: "Give each action a unique anchor.", source: error });
          }
          if (anchors.length) return { ...result, ...warned, errors: [...result.errors, ...anchors] };
        }
        if (result.success || !result.errors.some((e) => e.producer === "motion.cues") ||
            (typeof source !== "string" && "read" in source)) return notes.length ? { ...result, ...warned } : result;
        const selection = select(source);
        const prefix = request.run({ selection,
          local: typeof source !== "string" && "type" in source ? source : undefined },
          (context) => readCueTracks(context.member("performance", selection.id, selection.scope)));
        if (!prefix.value?.length) return result;
        return { ...result, value: preparePerformanceReader({
          cues: prefix.value, events: [], actions: [], contacts: [], interactions: [], simulations: [], custody: [],
        }, { start: 0, end: 0 }, () => motionFailure("motion.cues", "timing", null,
          "a complete cue track", "Partial cue information cannot be played.")) };
      },
      playbackWindow: (window) => prepare(window.performance, windowDemand(window, false)),
      shapeWindow: (window) => prepare(window.performance, windowDemand(window, true)),
      extent(source, performer) {
        const result: Timing = timing(source);
        if (!result.success) return { ...result, value: null };
        if (performer === undefined) return { success: true, value: result.value.interval };
        if (!result.value.performers.includes(performer)) return motionFailure("motion.extent", "reference",
          performer, "a declared performer", "The performer does not exist.");
        const selected = result.value.actions.filter((row) => row.performer === performer);
        return { success: true, value: selected.length === 0 ? { start: 0, end: 0 } : {
          start: selected.reduce((t, row) => Math.min(t, row.interval.start), Infinity),
          end: selected.reduce((t, row) => Math.max(t, row.interval.end), -Infinity),
        } };
      },
      instant(source, cue) {
        const result: Timing = timing(source);
        if (!result.success) return { ...result, value: null };
        const time: number | null = resolveInstant(result.value, cue);
        if (time !== null) return { success: true, value: time };
        const values: string[] = cue.type === "instant"
          ? result.value.actions.filter((row) => row.performer === cue.performer && row.action === cue.anchor)
            .flatMap((row) => row.instants.map((instant) => instant.name))
          : cue.type === "cue" ? result.value.cues.filter((row) => row.track === cue.track).map((row) => row.event)
          : result.value.interactions.filter((row) => row.kind === "hit" && row.target === cue.on).map((row) => row.id);
        const resultError = motionFailure("motion.instant", "reference", cue.type,
          "one resolved occurrence", "The cue is missing or ambiguous.");
        return { ...resultError, errors: resultError.errors.map((row) => ({
          ...row, feasible: { kind: "alternatives" as const, values },
        })) };
      },
      eventWindow(source, interval) {
        const result: Timing = timing(source);
        if (!result.success) return { ...result, value: null };
        const { start, end } = interval;
        if (!(start >= result.value.interval.start && end <= result.value.interval.end && start <= end))
          return motionFailure("motion.eventWindow", "range", null, "a covered interval",
            "The event range lies outside the performance.");
        return { success: true, value: result.value.events.filter((e) =>
          e.filmSecond >= start && e.filmSecond < end) };
      },
      diagnose(source) {
        const diagnosis = diagnoseActions(timing(source, true));
        if (diagnosis.success && !(typeof source === "object" && "read" in source))
          (globalThis as IAutoMoviePreparationHost).__automovieMotionDiagnosis?.(select(source).id, diagnosis.value);
        return diagnosis;
      },
    };
  };
}

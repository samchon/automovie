import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerRequest as Request,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionPerformance as Performance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { installReplay } from "../playback/prepareDomains";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { IPerformanceTiming } from "./IPerformanceTiming";
import { bindPerformance } from "./bindPerformance";
import { branchPerformance } from "./branchPerformance";
import { prepareCueTracks } from "./prepareCueTracks";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { prepareSnapshot } from "./prepareSnapshot";
import { readTiming } from "./readTiming";
import type { registerPhaseClock } from "./registerPhaseClock";
import { resolveInstant } from "./resolveInstant";
import { selectWindow } from "./selectWindow";

type Selection = IAutoMovieCompilerSelection<"performance">;
type Timing = IAutoMovieResult<IPerformanceTiming, IAutoMovieCompilerFinding, IPerformanceTiming | null>;
type Methods = Pick<Motion, "extent" | "instant" | "eventWindow" | "diagnose" | "branch" |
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
  const snapshot = registry.register<{
    selection: Selection; demand: Reader.IRequest;
  }, IPerformanceSnapshot, string, "content">({
    name: "motion.performance", keying: "content",
    execute: (context, { input }) => prepareSnapshot(context, input.selection, clock, input.demand),
  });
  return (request) => {
    function timing(source: Reader.ISource): Timing {
      if (typeof source !== "string" && "read" in source) {
        const opening = source.read({ filmSecond: source.interval.start });
        if (!opening.success) return opening;
        return { success: true, value: {
          interval: source.interval, calls: [], tracks: [], performers: opening.value.performers.map((row) => row.id),
          actions: source.actions, cues: source.cues, interactions: source.interactions, events: source.events,
        } };
      }
      const selection: Selection = select(source);
      return request.run({ selection, local: typeof source !== "string" && "type" in source ? source : undefined },
        (context) => readTiming(context, selection, clock));
    }
    function build(source: Reader.ISource, demand: Reader.IRequest = {}, recording: boolean = false):
      IAutoMovieResult<Reader, IAutoMovieCompilerFinding, Reader | null> {
      if (typeof source !== "string" && "read" in source) return selectWindow(source, demand);
      const selection: Selection = select(source);
      const scope: Request = typeof source !== "string" && "type" in source ? request.with(source) : request;
      const result = scope.run({ selection }, (context) =>
        snapshot(context, { type: "content", input: { selection, demand } }));
      return result.success ? bindPerformance(scope, result.value, demand, recording, replay) : result;
    }
    const prepare: Methods["prepare"] = (source, demand, recording) => {
      const result = build(source, demand, recording);
      return result.success ? result : { ...result, value: null };
    };
    return {
      prepare,
      branch(source, edit) {
        const original = prepare(source);
        if (!original.success) return original;
        const scope = typeof source !== "string" && "type" in source ? request.with(source) : request;
        return branchPerformance(scope, clock, original.value, edit);
      },
      diagnostic(source, demand) {
        const result = build(source, demand);
        if (result.success || !result.errors.some((e) => e.producer === "motion.cues") ||
            (typeof source !== "string" && "read" in source)) return result;
        const selection = select(source);
        const prefix = request.run({ selection,
          local: typeof source !== "string" && "type" in source ? source : undefined },
          (context) => prepareCueTracks(context.member("performance", selection.id, selection.scope)?.field("cues")?.value));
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
        const result: Timing = timing(source);
        if (!result.value) return { success: false, value: null, errors: result.errors };
        const rows: Motion.IOutcome[] = result.value.actions.map((row) => ({
          performer: row.performer, action: row.action, findings: [],
          outcome: { success: true, value: row },
        }));
        if (!result.success) {
          const data: IPerformanceTiming = result.value;
          for (const error of result.errors) {
            const [, i, , j] = error.segments;
            if (typeof i !== "number" || typeof j !== "number" || !data.performers[i])
              return { ...result, value: null };
            const performer: string = data.performers[i]!;
            const action: string = data.calls.find((call) =>
              call.index === i && call.ordinal === j)?.action ?? String(j);
            rows.push({ performer, action, findings: [],
              outcome: { success: false, value: null, errors: [error] } });
          }
        }
        return { success: true, value: rows };
      },
    };
  };
}

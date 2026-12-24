import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryRandom as Random,
} from "@automovie/geometry";
import type {
  AutoMovieSolverTermination,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieResult,
  IAutoMovieSolverWitness,
  IAutoMovieMotionPerformance as Performance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { prepareAgreement } from "../agreed-timing/prepareAgreement";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IHumanSelection } from "../human-selection/IHumanSelection";
import { prepareHumanDraw } from "../human-selection/prepareHumanDraw";
import { proficiencyShare } from "../human-selection/proficiencyShare";
import { responseDelay } from "../human-selection/responseDelay";
import type { ISpokenLine } from "../human-speech/ISpokenLine";
import { gatherSpeech } from "../human-speech/gatherSpeech";
import { prepareSpeakers } from "../human-speech/prepareSpeakers";
import { speechSeconds } from "../human-speech/speechSeconds";
import { spokenBy } from "../human-speech/spokenBy";
import type { readDefence } from "../human-strike/readDefence";
import { motionFailure } from "../motion/motionFailure";
import { motionFinding } from "../motion/motionFinding";
import type { ICallList } from "./ICallList";
import type { IPerformanceCall } from "./IPerformanceCall";
import type { IPerformanceTiming } from "./IPerformanceTiming";
import type { IPlacedTrack } from "./IPlacedTrack";
import type { IScheduleFinding } from "./IScheduleFinding";
import { deliverCues } from "./deliverCues";
import { indexBeatCues } from "./indexBeatCues";
import { placeAction } from "./placeAction";
import type { registerPhaseClock } from "./registerPhaseClock";
import { resolveInstant } from "./resolveInstant";

/** Follow explicit timing dependencies, retaining authored order for equal-time effects. */
export function schedulePerformance(
  context: Context,
  clock: ReturnType<typeof registerPhaseClock>,
  performers: readonly string[],
  calls: readonly IPerformanceCall[],
  cues: readonly Reader.ICue[],
  selection?: Pick<IHumanSelection, "performers" | "props" | "siteBone">,
  diagnose = false,
  speech: readonly ICallList.ISpeech[] = [],
): IAutoMovieResult<IPerformanceTiming, Registry.IRelative<string>, IPerformanceTiming> {
  const errors: IScheduleFinding[] = [];
  const humans: IHumanAction[] = [];
  const entities: IPerformanceTiming.IEntity[] = [];
  const tracks: IPlacedTrack[] = [];
  const active: Set<IPerformanceCall> = new Set();
  const done: Map<IPerformanceCall, readonly Reader.IAction[]> = new Map();
  const index: Map<string, Map<string, IPerformanceCall>> = new Map();
  const previous: Map<IPerformanceCall, IPerformanceCall> = new Map();
  const next = new Map<IPerformanceCall, IPerformanceCall>();
  const latest: Map<string, IPerformanceCall> = new Map();
  const instances = new Map<IPerformanceCall, number>();
  const counts = new Map<string, Map<string, number>>();
  /** The dropped action that each waiting action waits for. */
  const blocked: Map<IPerformanceCall, IPerformanceCall> = new Map();
  let measuring: IPerformanceCall | undefined;
  for (const performer of performers) index.set(performer, new Map());
  for (const call of calls) {
    let actor = counts.get(call.performer);
    if (!actor) counts.set(call.performer, actor = new Map());
    const count = (actor.get(call.program.id) ?? 0) + 1;
    actor.set(call.program.id, count);
    instances.set(call, count);
    index.get(call.performer)!.set(call.action.id, call);
    if (call.action.overlay === undefined) {
      const before: IPerformanceCall | undefined = latest.get(call.performer);
      if (before) {
        previous.set(call, before);
        next.set(before, call);
      }
      latest.set(call.performer, call);
    }
  }
  function depend(consumer: IPerformanceCall, source: IPerformanceCall): void {
    if (!blocked.has(consumer) && !done.has(consumer))
      blocked.set(consumer, blocked.get(source) ?? source);
  }
  function lookup(
    key: Performance.IActionKey,
    consumer = measuring,
  ): readonly Reader.IAction[] {
    const call: IPerformanceCall | undefined = index.get(key.performer)?.get(
      key.action,
    );
    if (!call) return [];
    const rows = place(call);
    if (consumer && !rows.length && call !== consumer) depend(consumer, call);
    return rows;
  }
  const speakers = prepareSpeakers(calls);
  const voices = new Map<ICallList.ISpeech, ISpokenLine | null>();
  const voicing = new Set<ICallList.ISpeech>();
  /** Place a line of the performance's own, null when its cue has no time or returns to it. */
  function voice(
    item: ICallList.ISpeech,
    consumer?: IPerformanceCall,
  ): ISpokenLine | null {
    const known = voices.get(item);
    if (known !== undefined) return known;
    if (voicing.has(item)) return null;
    const { index: ordinal, track } = item;
    voicing.add(item);
    const read = when(track.start, {
      performer: track.performer,
      index: performers.indexOf(track.performer),
      draw: ["speech", track.line],
      call: consumer,
    });
    const start = read === null || Math3.overflowsBinary64(read) ? null : read;
    voicing.delete(item);
    if (start === null || start < 0)
      errors.push(motionFinding("motion.speech", start === null ? "reference" : "timing", ["speech", ordinal, "start"],
        start, "a resolved start inside the film", `The line "${track.line}" of ${track.performer} ${
          start === null ? "starts on a cue without a time" : "starts before the film"}.`,
        "Start the line on a film second or on a cue that does not wait for it."));
    const placed = start === null || start < 0
      ? null
      : {
          performer: track.performer,
          speech: track,
          start,
          end: start + speechSeconds(track),
          path: ["speech", ordinal],
        };
    voices.set(item, placed);
    return placed;
  }
  /** Find a line wherever it is spoken: on a track of its own, or by an action. */
  function spoken(
    performer: string,
    line: string,
    consumer?: IPerformanceCall,
  ): ISpokenLine | null {
    const own = speech.find(
      ({ track }) => track.performer === performer && track.line === line,
    );
    if (own) return voice(own, consumer);
    for (const { action: { id } } of speakers(performer, line)) {
      if (!lookup({ performer, action: id }, consumer).length) continue;
      const found = humans.filter(({ row }) => row.performer === performer && row.action === id)
        .flatMap(spokenBy).find((item) => item.speech.line === line);
      if (found) return found;
    }
    return null;
  }
  interface IWaiting {
    readonly performer: string;
    readonly index: number;

    /** What names the draws of its delay in the performer's stream. */
    readonly draw: readonly string[];
    readonly call?: IPerformanceCall;
  }
  function opens(
    at: Performance.IStart,
    call: IPerformanceCall,
  ): number | null {
    return when(at, {
      performer: call.performer,
      index: call.index,
      draw: [call.action.id],
      call,
    });
  }
  function when(
    at: Performance.IStart,
    { performer, index: seat, draw, call }: IWaiting,
  ): number | null {
    if (typeof at === "number") return at;
    if (at.type === "join") {
      let last: number = 0;
      for (const key of at.after) {
        const rows: readonly Reader.IAction[] = lookup(key, call);
        if (!rows.length) return null;
        last = Math.max(last, rows[rows.length - 1]!.interval.end);
      }
      return last;
    }

    const opened = at.type === "instant" ? openedAt(at) : undefined;
    const actions: readonly Reader.IAction[] = at.type === "instant" && opened === undefined
      ? lookup({ performer: at.performer, action: at.anchor }, call)
      : [];
    const line = at.type === "speech"
      ? spoken(at.performer, at.line, call)
      : null;
    const time = opened ??
      resolveInstant({ actions, cues, interactions: [], ...(line && { speech: [line] }) }, at);
    if (time === null || at.latency === undefined) return time;
    const actor = selection?.performers[seat];
    if (at.latency !== "reaction" && at.latency.spread === 0)
      return time +
      responseDelay(at.latency, undefined);
    const stream = actor?.seed;
    const seed = stream === undefined
      ? undefined
      : Random.deriveSeed(String(stream), performer, ...draw, "latency");
    const profile = at.latency === "reaction" ? actor?.profile : undefined;
    let anticipation = 0;
    if (at.type === "cue" && at.latency === "reaction") {
      beatIndex ??= indexBeatCues(cues);
      const warnings = beatIndex.get(`${at.track}\0${at.event}Caution`);
      if (
        warnings?.rows.some(
        (cue) => cue.index === at.index && cue.filmSecond < time - (at.offset ?? 0),
      )
      ) {
        const skill = profile?.proficiency;
        if (!skill) return null;
        anticipation = proficiencyShare(skill, "anticipation");
      }
    }
    return time +
      responseDelay(at.latency, seed, profile?.attributes?.morale, anticipation);
  }
  const starts = new Map<IPerformanceCall, number>();
  const departing = new Set<IPerformanceCall>();
  /** The start of an action depends on its departure alone, so reading it must
   * not place the action. A departure that pins align can still move and stays
   * a dependency on the placed action. */
  function openedAt(
    at: Extract<Performance.ICue, { type: "instant" }>,
  ): number | undefined {
    const target = departs(at);
    const entry = target ? startOf(target) : null;
    return entry === null ? undefined : entry + (at.offset ?? 0);
  }
  /** The action not yet placed whose departure alone gives an instant. */
  function departs(
    at: Extract<Performance.ICue, { type: "instant" }>,
  ): IPerformanceCall | undefined {
    if (at.name !== "start" || at.calls?.length || at.iterations?.length)
      return undefined;
    const target = index.get(at.performer)?.get(at.anchor);
    if (
      !target ||
      done.has(target) ||
      (target.action.at === undefined &&
      target.action.pins?.length)
    )
      return undefined;
    const { commands } = target.program;
    return commands.length === 1 && commands[0]!.type === "compose"
      ? target
      : undefined;
  }
  // A diagnostic may remove an ordering edge. An overlay, interruption or
  // read of entered state still requires the actual predecessor.
  function predecessor(call: IPerformanceCall) {
    const { action, performer } = call;
    let parent = action.overlay === undefined
      ? previous.get(call)
      : index.get(performer)?.get(action.overlay);
    let chain: readonly Reader.IAction[] = [];
    while (parent) {
      // Resolving a back edge closes the cycle and removes the active
      // marker. Remember it before placement so it cannot be skipped.
      const backEdge = active.has(parent);
      chain = place(parent);
      if (
        chain.length ||
        !diagnose ||
        backEdge ||
        parent.action.interruptedBy ||
        !independentClock(call)
      )
        break;
      parent = previous.get(parent);
    }
    if (parent && !chain.length) depend(call, parent);
    const skipped = diagnose && !action.overlay && previous.get(call) !== parent
      ? previous.get(call)
      : undefined;
    return { parent, chain, skipped };
  }
  /**
   * Whether the departure of an action waits for one that is being placed.
   *
   * It then has no start yet. Reading it anyway would place the waiting action
   * back into the one it waits for, and refuse a schedule without a cycle.
   */
  function awaits(
    call: IPerformanceCall,
    seen: Set<IPerformanceCall> = new Set(),
  ): boolean {
    if (active.has(call)) return true;
    if (done.has(call) || seen.has(call)) return false;
    seen.add(call);
    const { action: { at, overlay, pins }, performer } = call;
    const parent = overlay === undefined
      ? previous.get(call)
      : index.get(performer)?.get(overlay);
    return (!!parent &&
      awaits(parent, seen)) || (at !== undefined &&
      follows(at, seen)) ||
      !!pins?.some((pin) => follows(pin.at, seen));
  }
  function follows(
    at: Performance.IStart,
    seen: Set<IPerformanceCall>,
  ): boolean {
    if (typeof at === "number") return false;
    const sources: (IPerformanceCall | undefined)[] = [];
    if (at.type === "join")
      for (const key of at.after)
      sources.push(index.get(key.performer)?.get(key.action));
    else if (at.type === "instant") {
      // The start of an action that is being placed is known before its other instants.
      const target = departs(at);
      if (!target || !starts.has(target))
        sources.push(index.get(at.performer)?.get(at.anchor));
    } else if (at.type === "speech") {
      const own = speech.find(
        ({ track }) => track.performer === at.performer && track.line === at.line,
      );
      if (own)
        return !voices.has(own) &&
        !voicing.has(own) &&
        follows(own.track.start, seen);
      sources.push(...speakers(at.performer, at.line));
    }
    return sources.some((source) => !!source && awaits(source, seen));
  }
  function startOf(call: IPerformanceCall): number | null {
    const known = starts.get(call);
    if (known !== undefined) return known;
    if (
      active.has(call) ||
      done.has(call) ||
      departing.has(call) ||
      awaits(call)
    )
      return null;
    departing.add(call);
    const time = departure(call);
    departing.delete(call);
    if (time !== null) starts.set(call, time);
    return time;
  }
  function departure(call: IPerformanceCall): number | null {
    const { action } = call;
    const { parent, chain } = predecessor(call);
    if (!parent && action.overlay !== undefined) return null;
    if (parent && !chain.length) return null;
    const opening = !chain.length
      ? 0
      : action.overlay === undefined
        ? chain[chain.length - 1]!.interval.end
        : chain[0]!.interval.start;
    const time = action.at === undefined ? opening : opens(action.at, call);
    return time === null || Math3.overflowsBinary64(time) || time < opening
      ? null
      : time;
  }
  // Resolve a peer's wait only when its selected phase is evaluated. A
  // duration-only phase has no dependency on unrelated prior action rows.
  let beatIndex: ReturnType<typeof indexBeatCues> | undefined;
  let activePerformer: string | undefined;
  const measure: typeof clock = (ctx, { input }) => {
    const prior = new Set<Reader.IAction>();
    let stimuli: (readDefence.IStimulus & { performer: string; action: string })[] | undefined;
    let contacts: { performer: string; action: string; time: number }[] | undefined;
    let ranged = false;
    const beats = new Map<string, number>();
    let cycle: ReturnType<typeof motionFailure> | undefined;
    function visit(
      length: typeof input.sequence.phases[number]["length"],
      path: (string | number)[],
    ): void {
      if (!length || typeof length === "number") return;
      if (length.type === "range") {
        ranged = true;
      } else if (length.type === "until" || length.type === "reaction") {
        const { performer, action } = length.against;
        const target = index.get(performer)?.get(action);
        if (target && active.has(target)) {
          cycle = motionFailure("motion.schedule", "cycle", action, "an acyclic phase dependency",
            "This wait returns to an action already being timed.", [...path, "against"]);
          return;
        }
        const rows = lookup(length.against);
        // An indexed peer can still be inside the same pending agreement.
        // Preserve its own refusal and measure the role with the available rows.
        if (length.type === "until" && !target) {
          cycle = motionFailure("motion.schedule", "reference", action, "a placed action to wait for",
            "The referenced action has not been placed.", [...path, "against"]);
          return;
        }
        if (length.type === "reaction" && rows.length !== 1) {
          cycle = motionFailure("motion.schedule", "reference", action, "one placed action to answer",
            "The reaction has no unique stimulus.", [...path, "against"]);
          return;
        }
        if (length.type === "reaction") {
          const placed = humans.find(
            ({ row }) => row.performer === performer && row.action === action,
          );
          const strike = placed?.parts.find(
            (part) => part.type === "strike" || part.type === "reachStrike",
          );
          const launchInstant = strike &&
            rows[0]!.instants.find((a) => a.name === strike.props.start)?.filmSecond;
          if (launchInstant === undefined) {
            cycle = motionFailure("motion.schedule", "reference", action, "a strike with a bound launch",
              "The referenced action has no strike to read.", [...path, "against"]);
            return;
          }
          (stimuli ??= []).push({
            performer,
            action,
            launch: rows[0]!.interval.start,
            telegraph: strike?.type === "strike"
              ? (strike.props.telegraph ?? 0)
              : 0,
          });
        } else if (
          length.event === undefined &&
          rows.length === 1 &&
          rows[0]!.decisive === null
        ) {
          const placed = humans.find(
            ({ row }) => row.performer === performer && row.action === action,
          );
          const strikes = placed?.parts.filter((part) => part.type === "strike" || part.type === "reachStrike") ??
            [];
          if (strikes.length === 1) {
            const time = rows[0]!.instants.find(
              (a) => a.name === strikes[0]!.props.time,
            )?.filmSecond;
            if (time !== undefined)
              (contacts ??= []).push({ performer, action, time });
          }
        }
        for (const row of rows) prior.add(row);
        if (length.type === "reaction")
          visit(length.movement, [...path, "movement"]);
        else {
          if (length.before !== undefined)
            visit(length.before, [...path, "before"]);
          if (length.after !== undefined)
            visit(length.after, [...path, "after"]);
        }
      } else if (length.type === "beat" && length.source.type !== "tempo") {
        const key = `${length.source.entity}\0${length.source.event ?? "beat"}`;
        beats.set(key, Math.max(beats.get(key) ?? 0, length.count));
      } else if (length.type === "longest")
        length.of.forEach((l, i) => visit(l, [...path, "of", i]));
      else if (length.type === "part") {
        visit(length.of, [...path, "of"]);
        visit(length.share, [...path, "share"]);
      } else if (length.type === "split") {
        visit(length.of, [...path, "of"]);
        visit(length.lead, [...path, "lead"]);
      } else if (length.type === "film" && length.before !== undefined)
        visit(length.before, [...path, "before"]);
      else if (length.type === "entered") {
        const { interval } = length;
        if (interval !== undefined && input.entered?.family === length.family &&
            Object.hasOwn(input.entered.events, length.event) && !(typeof interval === "object" &&
              "limb" in interval))
          visit(interval, [...path, "interval"]);
        visit(length.otherwise, [...path, "otherwise"]);
      }
    }
    for (let i = 0; i < input.sequence.phases.length; ++i) {
      const length = input.sequence.phases[i]!.length;
      if (length && typeof length !== "number")
        visit(length, ["phases", i, "length"]);
    }
    if (cycle) return cycle;
    const proficiency = ranged && !input.defender && activePerformer
      ? selection?.performers.find(({ id }) => id === activePerformer)?.profile?.proficiency
      : undefined;
    const selected: Reader.ICue[] = [];
    for (const [key, count] of beats) {
      beatIndex ??= indexBeatCues(cues);
      const series = beatIndex.get(key);
      if (!series || !Number.isSafeInteger(count) || count <= 0) continue;
      const { rows, ordered } = series;
      // Authored cues may be out of order. Preserve them for refusal and
      // seek only within a track known to be chronological.
      let first = 0;
      if (ordered) {
        let end = rows.length;
        while (first < end) {
          const mid = (first + end) >>> 1;
          if (rows[mid]!.filmSecond < input.start) first = mid + 1;
          else end = mid;
        }
      }
      for (let i = first, taken = 0; i < rows.length && taken < count; ++i) {
        const cue = rows[i]!;
        if (cue.filmSecond < input.start) continue;
        selected.push(cue);
        ++taken;
      }
    }
    return clock(ctx, {
      type: "content",
      input: {
        ...input,
        ...(proficiency && { proficiency }),
        ...(stimuli && { stimuli }),
        ...(contacts && { contacts }),
        prior: [...prior],
        cues: selected,
      },
    });
  };
  const state = {
    draw: prepareHumanDraw((key) => context.digest(key)),
    performers: selection?.performers ?? performers.map((id) => ({ id })),
    get props() { return selection?.props ?? []; },
    siteBone: selection?.siteBone,
    against(key: Performance.IActionKey) {
      if (!lookup(key).length) return [];
      return humans.filter(({ row }) => row.performer === key.performer && row.action === key.action);
    },
    beforeHands(actor: string, start: number): void {
      // An earlier grip can belong to a performer declared later in the cast.
      // Base actions never overlap, so none after the first one to reach the
      // requested instant can begin before it. Their starts may depend on
      // the action being placed and must not be resolved here.
      let reached = false;
      const later = new Set<string>();
      for (const other of index.get(actor)?.values() ?? []) {
        const { id, overlay } = other.action;
        if (overlay === undefined ? reached : later.has(overlay)) {
          later.add(id);
          continue;
        }
        if (!done.has(other)) {
          const pending = active.has(other);
          const opening = pending ? starts.get(other) : startOf(other);
          if (typeof opening === "number" && opening >= start) {
            later.add(id);
            if (overlay === undefined) reached = true;
            continue;
          }
          if (pending || typeof opening !== "number") continue;
          place(other);
        }
        const rows = done.get(other);
        if (
          overlay === undefined && rows?.length && rows[rows.length - 1]!.interval.end >= start
        )
          reached = true;
      }
    },
  };
  const agree = prepareAgreement(context, measure, calls, startOf);
  function place(call: IPerformanceCall): readonly Reader.IAction[] {
    const cached: readonly Reader.IAction[] | undefined = done.get(call);
    if (cached) return cached;
    const { action, performer } = call;
    const path: (string | number)[] = [
      "performers",
      call.index,
      "actions",
      call.ordinal,
    ];
    function refuse(
      kind: string,
      reason: string,
      field: string,
      dropped?: string,
      detail?: { readonly termination?: AutoMovieSolverTermination; readonly witness?: IAutoMovieSolverWitness },
    ): readonly Reader.IAction[] {
      if (diagnose && done.has(call)) return [];
      const cause: string | undefined = blocked.get(call)?.action.id ?? dropped;
      const base: Registry.IRelative<string> = motionFinding(
        "motion.schedule",
        kind,
        [...path, field],
        action.id,
        "a uniquely resolved feasible action time",
        cause === undefined
          ? reason
          : `${reason} It waits for "${cause}", which was dropped.`,
        "Check the action dependency and its clock.",
        detail,
      );
      const filmTime = starts.get(call);
      const error: IScheduleFinding = {
        ...base,
        performer,
        act: call.program.id,
        instance: instances.get(call)!,
        ...(filmTime === undefined ? {} : { filmTime }),
      };
      errors.push(
        cause === undefined
          ? error
          : { ...error, kind: "dependency", firstDroppedAction: cause },
      );
      active.delete(call);
      done.set(call, []);
      return [];
    }
    if (active.has(call))
      return refuse("cycle", "The timing chain returns to this occurrence.", "at");
    active.add(call);
    const { parent, chain, skipped } = predecessor(call);
    if (action.overlay !== undefined && !parent)
      return refuse("reference", "The carrier is absent.", "overlay");
    if (parent && !chain.length) return refuse("dependency", "The entry action was dropped.",
      action.overlay === undefined ? "at" : "overlay", parent.action.id);
    const opening: number = !chain.length
      ? 0
      : action.overlay === undefined
        ? chain[chain.length - 1]!.interval.end
        : chain[0]!.interval.start;
    let targets: Map<string, number> | undefined;
    for (const pin of action.pins ?? []) {
      targets ??= new Map();
      const target = opens(pin.at, call);
      if (target === null)
        return refuse("reference", "The pin cue is unresolved.", "pins");
      if (targets.has(pin.name) && targets.get(pin.name) !== target)
        return refuse("timing", "One instant cannot satisfy conflicting pins.", "pins");
      targets.set(pin.name, target);
    }
    const start: number | null = action.at === undefined
      ? (targets?.get("start") ?? opening)
      : (starts.get(call) ?? opens(action.at, call));
    if (start === null)
      return refuse("reference", "The start cue is unresolved.", "at");
    if (start < opening) return refuse("timing",
      `The action overlaps its predecessor: it starts ${(opening - start).toFixed(3)} s too early.`, "at");
    starts.set(call, start);
    if (
      parent?.action.interruptedBy &&
      action.overlay === undefined &&
      start !== opening
    )
      return refuse("timing", "The interrupting action must begin at the exact cut.", "at");
    const cut = action.until?.type === "instant" &&
      (action.until.performer !== performer || action.until.anchor !== action.id)
      ? lookup({ performer: action.until.performer, action: action.until.anchor }, call) : [];
    // An action cut within its own line reads the line once it is placed.
    const heard = action.until?.type === "speech" && !speakers(action.until.performer, action.until.line).includes(call)
      ? spoken(action.until.performer, action.until.line, call)
      : null;
    if (blocked.has(call))
      return refuse("dependency", "The required cut action was dropped.", "until");
    const prior = cut === chain ? chain : [...chain, ...cut];
    const pendingTracks: IPlacedTrack[] = [];
    const pendingEntities: IPerformanceTiming.IEntity[] = [];
    const pendingHumans: IHumanAction[] = [];
    const alignment = targets && action.at === undefined && !targets.has("start")
      ? { targets, leads: new Map<string, number>(), bind: false }
      : undefined;
    function attempt(entry: number): ReturnType<typeof placeAction> {
      const run = (): ReturnType<typeof placeAction> => {
        const savedPerformer = activePerformer;
        const savedCall = measuring;
        measuring = call;
        activePerformer = performer;
        try {
          return placeAction(
            context,
            measure,
            call,
            entry,
            {
              actions: prior,
              cues,
              interactions: [],
              ...(heard && { speech: [heard] }),
            },
            pendingTracks,
            pendingEntities,
            pendingHumans,
            agree,
            humans,
            next.get(call),
            state,
            alignment,
            skipped && (() => depend(call, skipped)),
          );
        } finally {
          activePerformer = savedPerformer;
          measuring = savedCall;
        }
      };
      return context.observe
        ? context.observe(`motion.action.${performer}.${action.id}`, run)
        : run();
    }
    // AutoMovie c86e551ac2^ prepareHumanScheduleAlignment. The lead to a
    // named instant determines departure. Iterate departure alignment on the
    // feasible interval [opening, ...) so moving targets converge cleanly.
    const MAX_PIN_ALIGNMENT_ITERATIONS = 4;
    let currentEntry = start;
    let placed = attempt(currentEntry);
    let measured = placed.success && targets
      ? pinTimes(placed.value, targets)
      : undefined;
    let alignmentIterations = 0;
    if (measured && targets && alignment &&
        !(parent?.action.interruptedBy && action.overlay === undefined)) {
      for (
        let iteration = 0;
        iteration < MAX_PIN_ALIGNMENT_ITERATIONS;
        ++iteration
      ) {
        let nextEntry: number | undefined;
        for (const [name, target] of targets) {
          const instant = measured?.get(name);
          if (instant === undefined)
            return refuse("reference", "The pin needs one named instant.", "pins");
          if (instant === target) continue;
          const lead = iteration === 0
            ? (alignment.leads.get(name) ?? (instant - currentEntry))
            : (instant - currentEntry);
          const aligned = target - lead;
          if (aligned >= opening && !Math3.overflowsBinary64(aligned)) {
            nextEntry = aligned;
            break;
          }
          return refuse(
            "timing",
            `The pinned approach would overlap its predecessor by ${(opening - aligned).toFixed(3)} s.`,
            "pins",
            undefined,
            {
              termination: "infeasible",
              witness: {
                task: "schedule.pinAlignment",
                filmSecond: target,
                measured: aligned,
                bound: opening,
                unit: "s",
              },
            },
          );
        }
        if (nextEntry === undefined || nextEntry === currentEntry) break;
        ++alignmentIterations;
        currentEntry = nextEntry;
        pendingTracks.length = 0;
        pendingEntities.length = 0;
        pendingHumans.length = 0;
        starts.set(call, currentEntry);
        alignment.bind = true;
        placed = attempt(currentEntry);
        if (!placed.success) break;
        measured = pinTimes(placed.value, targets);
      }
    }
    if (blocked.has(call))
      return refuse("dependency", "A required action was dropped.", "timing");
    if (!placed.success) {
      errors.push(...placed.errors.map((e): IScheduleFinding => {
        const tail = e.segments.at(-1);
        const filmTime = starts.get(call);
        return {
          ...e, segments: [...path, ...e.segments],
          performer, act: call.program.id, instance: instances.get(call)!,
          ...(filmTime === undefined ? {} : { filmTime }),
          ...(e.kind === "parameter" && typeof tail === "string" && !("axis" in e) ? { axis: tail } : {}),
        };
      }));
      active.delete(call);
      done.set(call, []);
      return [];
    }
    const rows: readonly Reader.IAction[] = placed.value;
    if (
      action.overlay !== undefined &&
      rows[rows.length -
      1]!.interval.end > chain[chain.length -
      1]!.interval.end
    )
      return refuse("timing", `The overlay ends at ${rows.at(-1)!.interval.end} s after its carrier ends at ${chain.at(-1)!.interval.end} s.`, "overlay");
    if (targets) for (const [name, target] of targets) {
      const actual = measured?.get(name);
      if (target !== actual) {
        return refuse(
          "timing",
          "The realized instant misses its pin.",
          "pins",
          undefined,
          {
            termination: alignmentIterations >= MAX_PIN_ALIGNMENT_ITERATIONS
              ? "exhausted"
              : "infeasible",
            witness: {
              task: "schedule.pinAlignment",
              filmSecond: target,
              ...(actual !== undefined ? { measured: actual } : {}),
              bound: target,
              unit: "s",
              ...(alignmentIterations > 0 ? { iterations: alignmentIterations } : {}),
            },
          },
        );
      }
    }
    if (done.has(call)) return [];
    tracks.push(...pendingTracks);
    entities.push(...pendingEntities);
    humans.push(...pendingHumans);
    active.delete(call);
    done.set(call, rows);
    return rows;
  }
  const actions: Reader.IAction[] = [];
  for (let i = 0; i < calls.length; ++i) {
    const rows = place(calls[i]!);
    for (let j = 0; j < rows.length; ++j) actions.push(rows[j]!);
  }
  if (humans.length) {
    const order = new Map<Reader.IAction["occurrence"], number>();
    for (let i = 0; i < actions.length; ++i)
      order.set(actions[i]!.occurrence, i);
    humans.sort(
      (a, b) => order.get(a.row.occurrence)! - order.get(b.row.occurrence)!,
    );
  }
  const delivered = deliverCues(cues, humans, performers, errors);
  tracks.sort((a, b) => a.start - b.start);
  const writers: Map<string, IPlacedTrack> = new Map();
  for (const item of tracks) {
    const key = item.command.type === "hold"
      ? item.command.constant
      : item.command.keys;
    const channels = key.type === "transform"
      ? ["position", "rotation"]
      : [key.type];
    for (const channel of channels) {
      const id: string = context.digest([
        key.channel.entity,
        key.channel.name,
        channel,
      ]);
      const writer = writers.get(id);
      if (writer && writer.stop > item.start)
        errors.push(motionFinding("motion.channel", "conflict", [], item.action, "a single active writer",
          "Two actions write one quantity at the same time.", "Separate the action intervals."));
      if (!writer || writer.stop < item.stop) writers.set(id, item);
    }
  }
  let end = 0;
  for (let i = 0; i < actions.length; ++i) {
    const rowEnd = actions[i]!.interval.end;
    if (rowEnd > end) end = rowEnd;
  }
  const lines = gatherSpeech(
    speech.flatMap((item) => voice(item) ?? []),
    humans,
    ({ performer, action }) => {
      const { until, interruptedBy } = index.get(performer)!.get(action)!.action;
      return until !== undefined || interruptedBy !== undefined;
    },
    errors,
  );
  for (const line of lines) end = Math.max(end, line.end);
  const events: Reader.IEvent[] = [];
  for (let i = 0; i < actions.length; ++i) {
    const rowEvents = actions[i]!.events;
    for (let j = 0; j < rowEvents.length; ++j) {
      const event = rowEvents[j]!;
      if (event.filmSecond >= 0 && event.filmSecond < end) events.push(event);
    }
  }
  events.sort((a, b) => a.filmSecond - b.filmSecond);
  const value: IPerformanceTiming = {
    interval: { start: 0, end },
    performers,
    actions,
    cues: delivered,
    events,
    interactions: [],
    humans,
    entities,
    tracks,
    ...(lines.length && { speech: lines }),
    calls: calls.map(({ index, ordinal, action }) => ({
      index,
      ordinal,
      action: action.id,
    })),
  };
  return errors.length
    ? { success: false, value, errors }
    : { success: true, value };
}

/** One pass over the realized clock. Repeated names have no unique time. */
function pinTimes(
  rows: readonly Reader.IAction[],
  targets: ReadonlyMap<string, number>,
): Map<string, number | undefined> {
  const times = new Map<string, number | undefined>();
  for (const row of rows) for (const { name, filmSecond } of row.instants)
    if (targets.has(name))
      times.set(name, times.has(name) ? undefined : filmSecond);
  return times;
}

function independentClock({ action, program }: IPerformanceCall): boolean {
  if (
    action.overlay !== undefined ||
    action.interruptedBy ||
    !program.commands.length
  )
    return false;
  return program.commands.every((command) => {
    // These commands supply both endpoints on the film clock.
    if (command.type === "hold" || command.type === "curve") return true;
    if (command.type !== "compose") return false;
    const { base, timing, stages, each } = command.law;
    if (timing.type === "agreed" || stages?.length || each) return false;
    const actor = action.bindings.find((input) => input.name === command.input);
    if (actor?.type !== "human") return false;
    const stance = base.type === "input" ? actor.binding?.operands?.[base.name] : base;
    return stance?.type === "stand" && !stance.props.on;
  });
}

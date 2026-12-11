import type {
  IAutoMovieCheckLegality,
  IAutoMovieComposition,
  IAutoMovieConstraintError,
  IAutoMovieEvaluateSchedule,
  IAutoMovieIntent,
  IAutoMovieMeasureSchedule,
  IAutoMovieResult,
  IAutoMovieSchedule,
  IAutoMovieScheduleContext,
  IAutoMovieScheduleEntry,
  IAutoMovieScheduleLaws,
  IAutoMovieScheduleSite,
  IAutoMovieScheduleWalk,
} from "@automovie/interface";

import { AutoMovieEngineScheduleError } from "./AutoMovieEngineScheduleError";
import { AutoMovieEngineSchedulePlace } from "./AutoMovieEngineSchedulePlace";
import { AutoMovieEngineScheduleWalk } from "./AutoMovieEngineScheduleWalk";

/** Public operations for Auto Movie Engine Schedule. */
export namespace AutoMovieEngineSchedule {
  /**
   * Prepare the first grid instant after a read one that a measured margin does not
   * certify, by conservative advancement (Mirtich 1996, Impulse-based Dynamic
   * Simulation of Rigid Body Systems, ch. 3): a check reads a margin `d` at an
   * instant, how far its value may still move before it can violate, and a
   * bound on how far the value can move from that instant to a later one; every
   * later instant the bound keeps below `d` cannot violate and is not read.
   *
   * The grid is a scan's own sequence of instants, by index. `travel(at, j)`
   * bounds how far the checked value can move between the instant read, `at`,
   * and instant `j`: a quantity in the margin's unit, not negative, that does
   * not decrease as `j` grows (a bound summed over the grid's steps, or a rate
   * bound times the elapsed time), or undefined where no bound is certified,
   * which then holds for every later `j` too. Instant `j` is certified when its
   * travel is strictly below the margin. The search gallops (one step, two,
   * four, ...) until an instant is not certified or the grid ends, then halves
   * the last gallop to the first such instant, so the bound is asked a number
   * of times logarithmic in the stretch certified. The instant returned is the
   * one a scan that read every instant would reach first with an uncertified
   * margin, so a scan that reads only the returned instants finds the same
   * first violation as a scan of every instant.
   *
   * @param end The index of the grid's last instant, at least `at`.
   * @param travel The bound on the value's movement from `at` to a later index,
   *   or undefined where none is certified.
   * @returns The reader of the index of the instant read, `at`, and how far the
   *   checked value may move from its reading there before it can violate, in
   *   the unit `travel` gives, zero or negative certifying nothing: the least index in `(at, end]` that is not certified, or `end + 1`
   *   when every instant to the end is.
   * @throws {RangeError} When the bound is negative or not a number.
   */
  export function prepareAdvanceGrid(
    end: number,
    travel: (from: number, to: number) => number | undefined,
  ): (at: number, margin: number) => number {
    return (at: number, margin: number): number => {
      if (margin <= 0 || at >= end) return at + 1;
      function certified(j: number): boolean {
        const moved: number | undefined = travel(at, j);
        if (moved === undefined) return false;
        if (moved < 0)
        throw new RangeError(`A grid advancement's bound is negative, ${moved}`);
        return moved < margin;
      }

    // Gallop: `lo` is the last index known certified, `hi` the first known not.
      let lo: number = at;
      let hi: number = end + 1;
      for (let step: number = 1; ; step *= 2) {
        const j: number = Math.min(end, at + step);
        if (!certified(j)) {
          hi = j;
          break;
        }
        lo = j;
        if (j === end) return end + 1;
      }

    // Halve the last gallop to the first index not certified.
      while (hi - lo > 1) {
        const mid: number = lo + Math.floor((hi - lo) / 2);
        if (certified(mid)) lo = mid;
        else hi = mid;
      }
      return hi;
    };
  }

  /**
   * Check a schedule against a production's rules: each rule's predicate reads
   * one entry in the whole schedule and returns a violation text or null. The
   * engine applies every rule to every entry and reports, never repairs.
   *
   * @param schedule The resolved schedule.
   * @param rules The production's rules.
   * @returns Every violation, by entry then rule order.
   */
  export function checkLegality(
    schedule: IAutoMovieSchedule,
    rules: readonly IAutoMovieCheckLegality.IRule[],
  ): IAutoMovieCheckLegality.IViolation[] {
    const violations: IAutoMovieCheckLegality.IViolation[] = [];
    for (const entry of schedule.entries)
      for (const rule of rules) {
        const detail: string | null = rule.check(entry, schedule);
        if (detail !== null)
          violations.push({ rule: rule.id, entry: entry.index, detail });
      }
    return violations;
  }

  /**
   * Prepare the schedule at one time, pure and seekable: the entries active then
   * with their phase, and each subject's latest state snapshot from an entry
   * already ended. Reading any time in any order gives the same answer.
   *
   * @param schedule The resolved schedule.
   * @returns The reader of a film time, seconds: the active entries and the
   *   subjects' states.
   */
  export function prepareEvaluate(
    schedule: IAutoMovieSchedule,
  ): (t: number) => IAutoMovieEvaluateSchedule.IInstant {
    // Each entry with its subject's place among the subjects.
    const named: string[] = [];
    const entries: readonly ISubjectEntry[] = schedule.entries.map(
      (entry: IAutoMovieScheduleEntry): ISubjectEntry => {
        const known: number = named.indexOf(entry.subject);
        return {
          entry,
          subject: known < 0 ? named.push(entry.subject) - 1 : known,
        };
      },
    );
    return (t: number): IAutoMovieEvaluateSchedule.IInstant => {
      const active: IAutoMovieEvaluateSchedule.IActive[] = [];

      // Each subject's latest ended entry, by the subject's place, and the
      // places in the order their first entries ended.
      const latest: (IAutoMovieScheduleEntry | undefined)[] = [];
      const order: number[] = [];
      for (const { entry, subject } of entries) {
        if (entry.start <= t && t < entry.end)
          active.push({
            entry,
            local: t - entry.start,
            ratio: (t - entry.start) / (entry.end - entry.start),
          });
        if (entry.end <= t && entry.state !== undefined) {
          const previous: IAutoMovieScheduleEntry | undefined = latest[subject];
          if (previous === undefined) order.push(subject);
          if (
            previous === undefined ||
            entry.end > previous.end ||
            (entry.end === previous.end && entry.index > previous.index)
          )
            latest[subject] = entry;
        }
      }
      const states: Record<string, unknown> = {};
      for (const subject of order)
        states[named[subject]!] = latest[subject]!.state;
      return { time: t, active, states };
    };
  }

  /**
   * Measure a schedule's pacing against the production's own classification:
   * actions per minute, the share of actions that follow the same subject's
   * previous action within the combination gap, each subject's lateral share of
   * displacement and idle seconds over its presence, and the share of time a
   * camera entry moves with the cut cadence. Targets for these numbers stay in
   * the production's research; the engine only counts.
   *
   * @param schedule The resolved schedule.
   * @param classify The production's classification of entries.
   * @returns The measurements.
   */
  export function measure(
    schedule: IAutoMovieSchedule,
    classify: IAutoMovieMeasureSchedule.IClassify,
  ): IAutoMovieMeasureSchedule.IMeasure {
    const minutes: number = schedule.end / 60;
    const actions: IAutoMovieScheduleEntry[] = schedule.entries.filter(
      (e: IAutoMovieScheduleEntry): boolean => classify.action(e),
    );
    const gap: number = classify.combinationGap ?? 0.5;
    let combined: number = 0;
    for (const [at, action] of actions.entries()) {
      const previous: IAutoMovieScheduleEntry | undefined = actions
        .slice(0, at)
        .filter(
          (earlier: IAutoMovieScheduleEntry): boolean =>
            earlier.subject === action.subject,
        )
        .at(-1);
      if (previous !== undefined && action.start - previous.end <= gap)
        combined++;
    }

    // Per subject: displacement shares, and idle time over its presence.
    const subjects: Record<string, IAutoMovieMeasureSchedule.ISubject> = {};
    for (const subject of schedule.entries
      .map((e: IAutoMovieScheduleEntry): string => e.subject)
      .filter((name, at, list): boolean => list.indexOf(name) === at)) {
      const own: IAutoMovieScheduleEntry[] = schedule.entries.filter(
        (e: IAutoMovieScheduleEntry): boolean => e.subject === subject,
      );
      let lateral: number = 0;
      let linear: number = 0;
      for (const e of own) {
        const d: IAutoMovieMeasureSchedule.IDisplacement | undefined =
          classify.displacement?.(e);
        lateral += Math.abs(d?.lateral ?? 0);
        linear += Math.abs(d?.linear ?? 0);
      }
      const presence: IAutoMovieMeasureSchedule.IPresence = classify.presence?.(
        subject,
      ) ?? { start: 0, end: schedule.end };
      const busy: number = union(
        own
          .filter((e: IAutoMovieScheduleEntry): boolean => !classify.idle?.(e))
          .map((e: IAutoMovieScheduleEntry): [number, number] => [
            Math.max(e.start, presence.start),
            Math.min(e.end, presence.end),
          ]),
      );
      subjects[subject] = {
        lateralShare: lateral + linear > 0 ? lateral / (lateral + linear) : 0,
        idleDuration: Math.max(0, presence.end - presence.start - busy),
      };
    }
    const moving: number = union(
      schedule.entries
        .filter(
          (e: IAutoMovieScheduleEntry): boolean =>
            classify.cameraMoves?.(e) === true,
        )
        .map((e: IAutoMovieScheduleEntry): [number, number] => [e.start, e.end]),
    );
    const cuts: number = schedule.entries.filter(
      (e: IAutoMovieScheduleEntry): boolean => classify.cut?.(e) === true,
    ).length;
    return {
      actionsPerMinute: minutes > 0 ? actions.length / minutes : 0,
      combinationShare: actions.length > 0 ? combined / actions.length : 0,
      subjects,
      cameraMotionShare: schedule.end > 0 ? moving / schedule.end : 0,
      cutsPerMinute: minutes > 0 ? cuts / minutes : 0,
    };
  }

  /**
   * Place a composition on the film clock with the production's pure laws.
   *
   * The walk is depth first in declaration order. A sequence starts each part
   * at the previous part's end; a parallel group starts every part at its own
   * start and ends at the latest end; `at` starts its part at the named
   * anchor's contact instant (its start when the timing gives no contact) plus
   * the offset, and the walk continues after the later of the cursor and that
   * part's end. An `at` that names an `event` reads that instant of the anchor,
   * which may then be a cue track of the laws, and one that names `align` asks
   * the laws' `align` when its part must start for that instant of the part's
   * first intent to fall there. An intent with `until` ends at its cut (a share
   * of its duration, the local second of a named event, or the
   * share at which the `until` law finds a proximity) and drops a contact after
   * the cut; a proximity the law reports as never met leaves the intent uncut,
   * so it runs to its end, while laws with no `until` at all cannot place a
   * proximity cut and throw; the entry records the cut, and the entry the next
   * part of a sequence places there records it as `interruptedBy`. For each
   * intent the production's `timing` gives its duration and optional contact
   * offset, then `outcome` and `state` read the entries placed so far, so an
   * outcome may depend on earlier state. Intents are retained by reference;
   * cuts are read as their tagged variants. Callers keep shared intent and
   * state records stable. Pure laws and unchanged inputs give the same
   * schedule.
   *
   * @param composition The composition.
   * @param laws The production's pure timing, outcome and state functions.
   * @returns The placed entries ordered by start time and the total duration.
   */
  export function resolve(
    composition: IAutoMovieComposition,
    laws: IAutoMovieScheduleLaws,
  ): IAutoMovieSchedule {
    const result = resolveResult(composition, laws);
    if (result.success) {
      if (result.value === null)
        throw new Error("An admitted schedule must provide its placements.");
      return result.value;
    }
    const failure: PlacementError = result.errors[0]!;
    throw failure.cause === "callback" ? failure.value : failure.diagnostic;
  }

  /**
   * Place a composition and retain the unrecoverable placement finding through
   * nested demands.
   *
   * @param composition The authored placement tree, in declaration order.
   * @param laws The production's callbacks and cue tracks.
   * @returns The same schedule as `resolve` on success. Each failure exposes a
   *   typed finding with the authored site and its diagnosis or thrown value.
   *   Its value keeps every completed placement, or is null when none played.
   */
  export function resolveResult(
    composition: IAutoMovieComposition,
    laws: IAutoMovieScheduleLaws,
  ): PlacementResult {
    return place(composition, laws);
  }

  /** A completed placement or the genuine schedule placed before an error. */
  export type PlacementResult = IAutoMovieResult<IAutoMovieSchedule | null, PlacementError>;

  /** A schedule's entry with its subject's place among the subjects. */
  interface ISubjectEntry {
    entry: IAutoMovieScheduleEntry;
    subject: number;
  }

  /** A placement's own constraint or its authored callback failure. */
  export type PlacementError = IPlacementDiagnosis | IPlacementCallbackError;

  /** A constraint the schedule rejected at a known authored placement. */
  export interface IPlacementDiagnosis extends IAutoMovieConstraintError {
    cause: "schedule";
    diagnostic: AutoMovieEngineScheduleError;
    site: IAutoMovieScheduleSite;
  }

  /** A production operation failed while placing the indicated node. */
  export interface IPlacementCallbackError extends IAutoMovieConstraintError {
    cause: "callback";
    axis: Exclude<keyof IAutoMovieScheduleLaws, "cues">;
    site: IAutoMovieScheduleSite;
  }

  class Failure {
    constructor(readonly finding: PlacementError) {}
  }

  function place(
    composition: IAutoMovieComposition,
    laws: IAutoMovieScheduleLaws,
  ): PlacementResult {
    function callback<A extends unknown[], R>(
      axis: IPlacementCallbackError["axis"],
      law: (...args: A) => R,
    ): (...args: A) => R {
      return (...args: A): R => {
        try {
          return law.apply(laws, args);
        } catch (error) {
          if (error instanceof Failure) throw error;
          const site: IAutoMovieScheduleSite = walk.site!();
          throw new Failure({
            domain: "constraint",
            kind: "temporal",
            severity: "error",
            cause: "callback",
            path: `callbacks.${axis}`,
            axis,
            value: error,
            expected: "the production operation supplies a value for this placement",
            reason: error instanceof Error ? error.message : `The ${axis} callback threw at this placement.`,
            fix: "Repair this production callback for the authored placement.",
            location: { filmTime: site.start },
            site,
          });
        }
      };
    }
    let nextIndex: number = 0;
    const walk: IWalking = {
      ...AutoMovieEngineScheduleWalk.create({
        ...(laws.cues === undefined ? {} : { cues: laws.cues }),
        timing: callback("timing", laws.timing),
        ...(laws.until && { until: callback("until", laws.until) }),
        ...(laws.align && { align: callback("align", laws.align) }),
        ...(laws.instants && { instants: callback("instants", laws.instants) }),
        ...(laws.realizedEnd && {
          realizedEnd: callback("realizedEnd", laws.realizedEnd),
        }),
        ...(laws.skipUnplaced && { skipUnplaced: laws.skipUnplaced }),
        ...(laws.outcome && { outcome: callback("outcome", laws.outcome) }),
        ...(laws.state && { state: callback("state", laws.state) }),
      }),
      slot: 0,
      site: undefined,
      reserveIndex: (): number => nextIndex++,
      waiting: [],
      placing: [],
      demanding: 0,
    };
    walk.meeting = (subject: string): number | undefined =>
      meeting(walk, subject);
    walk.horizon = (subject: string): number | undefined =>
      horizon(walk, subject);
    walk.demandAnchor = (anchor: string): IAutoMovieScheduleContext.Demand =>
      demandAnchor(walk, anchor);
    walk.demand = (subject: string, through?: number): IAutoMovieScheduleContext.Demand =>
      demand(walk, subject, through);
    try {
      const end: number = preparePlace(walk, composition)(0);
      return { success: true, value: readSchedule(walk, end) };
    } catch (error) {
      if (!(error instanceof Failure)) throw error;
      return {
        success: false,
        value: walk.entries.length === 0 ? null : readSchedule(walk, 0),
        errors: [error.finding],
      };
    }
  }

  /** Materialize only entries whose schedule callbacks finished. */
  function readSchedule(walk: IWalking, end: number): IAutoMovieSchedule {
    const sorted: IAutoMovieScheduleEntry[] = [...walk.entries].sort(
      (a: IAutoMovieScheduleEntry, b: IAutoMovieScheduleEntry): number =>
        a.start - b.start || a.index - b.index,
    );
    let latest: number = end;
    for (const entry of walk.entries)
      if (entry.end > latest) latest = entry.end;
    return {
      entries: sorted.map((e: IAutoMovieScheduleEntry) =>
        walk.interrupted[e.index] !== undefined
          ? { ...e, interruptedBy: walk.interrupted[e.index]! }
          : e,
      ),
      end: latest,
    };
  }

  /*
   * A walk with what its parallel groups have open, passed to every placement.
   *
   * A parallel group's parts are placed in declaration order. A law reading
   * a subject another part of its own group holds reads them as placed at
   * the group's start (`IAutoMovieScheduleContext.meeting`); a law reading a
   * subject whose actions a waiting part of another group holds places that
   * part first (`IAutoMovieScheduleContext.demand`): a topological order over
   * the reads, so a production need not declare the read subject's chain
   * before the reader's. A part already being placed when a demand asks for
   * it is a cycle of reads, and so is a part that names an anchor a part
   * being placed has not yet placed, past its leading actions that do not.
   */
  interface IWalking extends IAutoMovieScheduleWalk.IWalk {
    slot: number;
    site: (() => IAutoMovieScheduleSite) | undefined;
    reserveIndex: () => number;

    /*
     * The parts not yet placed.
     */
    waiting: IAutoMovieSchedulePart[];

    /*
     * The parts being placed, outermost first.
     */
    placing: IAutoMovieSchedulePart[];

    /*
     * How many demands are being answered.
     */
    demanding: number;
  }

  /*
   * A sequence part is placed from where a demand's prefix left it
   * (`IAutoMovieScheduleProgress`), any other part whole.
   */
  function placePart(walk: IWalking, part: IAutoMovieSchedulePart): number {
    part.status = "placing";
    walk.placing.push(part);
    try {
      if (part.node.type === "sequence") {
        const progress: IAutoMovieScheduleProgress =
          part.progress ?? fresh(part.start);
        part.progress = progress;
        part.advance!(progress);
        part.end = progress.at;
      } else part.end = part.place!(part.start);
    } finally {
      walk.placing.pop();
    }
    part.status = "placed";
    walk.waiting.splice(walk.waiting.indexOf(part), 1);
    return part.end;
  }

  /*
   * A sequence part waiting on an anchor a part being placed declares has
   * its leading actions that do not wait on it placed now, up to the first
   * that does: a person's actions before the one that answers the anchored
   * action are read as placed (a pick-up before the disarm that answers the
   * take), never as the entry they started from. Returns whether any action
   * was placed.
   */
  function placePrefix(
    walk: IWalking,
    part: IAutoMovieSchedulePart,
    readers: readonly IAutoMovieSchedulePart[],
    through: number = Infinity,
  ): boolean {
    if (part.node.type !== "sequence") return false;
    const progress: IAutoMovieScheduleProgress =
      part.progress ?? fresh(part.start);
    part.progress = progress;
    const first: number = progress.next;
    part.status = "placing";
    walk.placing.push(part);
    ++walk.demanding;
    try {
      part.advance!(progress, (named: readonly string[]): boolean =>
        progress.at >= through || waits(walk, named, readers),
      );
    } finally {
      --walk.demanding;
      walk.placing.pop();
      part.status = "pending";
    }
    if (progress.next >= part.node.parts.length) {
      part.status = "placed";
      part.end = progress.at;
      walk.waiting.splice(walk.waiting.indexOf(part), 1);
    }
    return progress.next > first;
  }

  /*
   * Whether a composition names an anchor a part being placed declares and
   * has not yet placed (in an `at`, a cut's `of` or its intents' parameters,
   * where a law names the action it answers): placing it now would read an
   * anchor not yet there.
   */
  function waits(
    walk: IWalking,
    named: readonly string[],
    readers: readonly IAutoMovieSchedulePart[],
  ): boolean {
    return readers.some((reader: IAutoMovieSchedulePart): boolean =>
      reader.anchors.some(
        (anchor: string): boolean =>
          AutoMovieEngineScheduleWalk.anchored(walk, anchor) === undefined &&
          named.includes(anchor),
      ),
    );
  }

  /*
   * Within one parallel group each actor reads the other as placed at the
   * group's start, for both roles alike: the innermost part being placed
   * whose group has another part holding the subject names that start.
   */
  function meeting(walk: IWalking, subject: string): number | undefined {
    for (let i: number = walk.placing.length - 1; i >= 0; --i) {
      const reader: IAutoMovieSchedulePart = walk.placing[i]!;
      if (
        reader.siblings.some(
          (part: IAutoMovieSchedulePart): boolean =>
            part !== reader && part.subjects.includes(subject),
        )
      )
        return reader.start;
    }
    return undefined;
  }

  /*
   * Up to the start of the part that holds a subject's next actions, the
   * subject holds the pose its placed actions end on; a part being placed
   * answers where no waiting one holds the subject (a cycle's partner).
   */
  function horizon(walk: IWalking, subject: string): number | undefined {
    const next: IAutoMovieSchedulePart | undefined =
      walk.waiting.find(
        (part: IAutoMovieSchedulePart): boolean =>
          part.status === "pending" && part.subjects.includes(subject),
      ) ??
      walk.waiting.find(
        (part: IAutoMovieSchedulePart): boolean =>
          part.status === "placing" && part.subjects.includes(subject),
      );
    return next?.progress?.at ?? next?.start;
  }

  /*
   * An anchor's own action is placed before the action that reads it.
   */
  function demandAnchor(
    walk: IWalking,
    anchor: string,
  ): IAutoMovieScheduleContext.Demand {
    const next: IAutoMovieSchedulePart | undefined = walk.waiting.find(
      (part: IAutoMovieSchedulePart): boolean =>
        part.status === "pending" && part.anchors.includes(anchor),
    );
    if (next === undefined) return "none";
    ++walk.demanding;
    try {
      placePart(walk, next);
    } finally {
      --walk.demanding;
    }
    return "placed";
  }

  /*
   * A subject's waiting part is placed before the action that reads it.
   */
  function demand(
    walk: IWalking,
    subject: string,
    through?: number,
  ): IAutoMovieScheduleContext.Demand {
    const next: IAutoMovieSchedulePart | undefined = walk.waiting.find(
      (part: IAutoMovieSchedulePart): boolean =>
        part.status === "pending" && part.subjects.includes(subject),
    );
    // A part that waits on an anchor a part being placed declares (`waits`)
    // has only its leading actions that do not wait placed (`placePrefix`);
    // past them the two read each other.
    if (next !== undefined) {
      const blocked: boolean = waits(walk, next.references, walk.placing);
      if (blocked || (through !== undefined && next.node.type === "sequence"))
        return placePrefix(walk, next, blocked ? [...walk.placing] : [], through)
          ? "placed"
          : blocked ? "cycle" : "none";
    }
    if (next !== undefined) {
      ++walk.demanding;
      try {
        placePart(walk, next);
      } finally {
        --walk.demanding;
      }
      return "placed";
    }
    return walk.demanding > 0 &&
      walk.waiting.some(
        (part: IAutoMovieSchedulePart): boolean =>
          part.status === "placing" && part.subjects.includes(subject),
      )
      ? "cycle"
      : "none";
  }

  /*
   * Prepare a sequence's parts, placed in order from its progress, each from the
   * previous one's end, until one the caller holds back (`until`). The entry
   * an intent's cut interrupts is the first one the next part places, found
   * by that part's leading intent: a demand may place another part's entries
   * among them.
   */
  function prepareAdvance(
    walk: IWalking,
    parts: readonly IAutoMovieComposition[],
  ): IAdvance {
    const links: readonly ISequenceLink[] = parts.map(
      (part: IAutoMovieComposition): ISequenceLink => ({
        part,
        place: preparePlace(walk, part),
        leading: AutoMovieEngineScheduleWalk.leading(part),
        references: references(part),
      }),
    );
    return (
      progress: IAutoMovieScheduleProgress,
      until?: (references: readonly string[]) => boolean,
    ): void => {
      for (; progress.next < links.length; ++progress.next) {
        const { part, place, leading, references }: ISequenceLink =
          links[progress.next]!;
        if (until !== undefined && until(references)) return;
        const first: number = walk.entries.length;
        progress.at = place(progress.at);
        const last: IAutoMovieScheduleEntry | undefined = walk.entries.at(-1);
        const own: IAutoMovieScheduleEntry | undefined = part.type === "intent"
          ? (walk.entries.length > first && last?.intent === leading ? last : undefined)
          : progress.cut === undefined
            ? undefined
            : walk.entries.find(
                (entry, i): boolean => i >= first && entry.intent === leading,
              );
        if (own === undefined && walk.entries.length === first) continue;
        if (progress.cut !== undefined && own !== undefined)
          walk.interrupted[progress.cut] = own.index;
        progress.cut =
          part.type === "intent" && own?.cut !== undefined ? own.index : undefined;
      }
    };
  }

  /*
   * A sequence's placing from its progress, until a part whose references the
   * caller holds back.
   */
  type IAdvance = (
    progress: IAutoMovieScheduleProgress,
    until?: (references: readonly string[]) => boolean,
  ) => void;

  /*
   * One part of a sequence, its placement, the intent it begins with and the
   * names it may refer an anchor by.
   */
  interface ISequenceLink {
    part: IAutoMovieComposition;
    place: (start: number) => number;
    leading: IAutoMovieIntent | undefined;
    references: readonly string[];
  }

  /*
   * Prepare a node's placement at its start, film seconds, which gives its end.
   */
  function preparePlace(
    walk: IWalking,
    node: IAutoMovieComposition,
  ): (start: number) => number {
    if (node.type === "intent")
      return located(
        walk, node, walk.slot++,
        AutoMovieEngineSchedulePlace.prepareIntent(walk, node.intent, walk.reserveIndex),
      );
    if (node.type === "sequence") {
      const advance: IAdvance = prepareAdvance(walk, node.parts);
      return (start: number): number => {
        const progress: IAutoMovieScheduleProgress = fresh(start);
        advance(progress);
        return progress.at;
      };
    }
    if (node.type === "parallel") {
      const held: readonly IHeldPart[] = node.parts.map(
        (part: IAutoMovieComposition): IHeldPart => ({
          node: part,
          ...(part.type === "sequence"
            ? { advance: prepareAdvance(walk, part.parts) }
            : { place: preparePlace(walk, part) }),
          subjects: subjects(part),
          anchors: anchors(part),
          references: references(part),
        }),
      );
      return (start: number): number => {
        const group: IAutoMovieSchedulePart[] = [];
        for (const part of held) {
          const record: IAutoMovieSchedulePart = {
            ...part,
            start,
            end: start,
            status: "pending",
            siblings: group,
          };
          group.push(record);
          walk.waiting.push(record);
        }
        return group.reduce(
          (end: number, part: IAutoMovieSchedulePart): number =>
            Math.max(
              end,
              part.status === "placed" ? part.end : placePart(walk, part),
            ),
          start,
        );
      };
    }
    return located(
      walk,
      node,
      walk.slot,
      AutoMovieEngineSchedulePlace.prepareAt(
        walk,
        node,
        (part: IAutoMovieComposition): ((start: number) => number) =>
          preparePlace(walk, part),
      ),
    );
  }

  /** Locate the first failing placement before unwinding a demand or alignment. */
  function located(
    walk: IWalking,
    node: IAutoMovieComposition,
    slot: number,
    place: (start: number) => number,
  ): (start: number) => number {
    const ordinal: number | undefined = node.type === "at"
      ? (node.index ?? (node.event === undefined ? undefined : 0))
      : node.type === "intent" && node.intent.until?.type === "anchor-event"
        ? (node.intent.until.index ?? 0)
        : undefined;
    return (start: number): number => {
      const outer = walk.site;
      walk.site = (): IAutoMovieScheduleSite => ({
        placement: node, slot, start, ...(ordinal === undefined ? {} : { ordinal }),
      });
      try {
        return place(start);
      } catch (error) {
        if (error instanceof AutoMovieEngineScheduleError) {
          const site: IAutoMovieScheduleSite = walk.site();
          if (
            ((error.code === "duplicate" && node.type === "intent" &&
              !walk.entries.some((entry: IAutoMovieScheduleEntry): boolean => entry.intent === node.intent)) ||
              (node.type === "at" &&
                (error.code === "anchor" || error.code === "event" || error.code === "index"))) &&
            walk.laws.skipUnplaced?.(error, site) === true
          )
            return start;
          const choices: string = error.alternatives.join(", ");
          throw new Failure({
            domain: "constraint",
            kind: error.code === "index" ? "range" : "temporal",
            severity: "error",
            cause: "schedule",
            path: `placements[${site.slot}].${error.code}`,
            value: error.value,
            expected: choices === "" ? "an admissible reference or placement value" : choices,
            reason: error.message,
            fix: choices === "" ? "Correct the named placement input." : `Choose an available value from ${choices}.`,
            location: { filmTime: site.start, ...(error.subject === undefined ? {} : { subject: error.subject }) },
            diagnostic: error,
            site,
          });
        }
        throw error;
      } finally {
        walk.site = outer;
      }
    };
  }
  /*
   * Total length of a union of intervals.
   */
  function union(intervals: [number, number][]): number {
    const sorted: [number, number][] = intervals
      .filter(([a, b]: [number, number]): boolean => b > a)
      .sort((x: [number, number], y: [number, number]): number => x[0] - y[0]);
    let total: number = 0;
    let end: number = -Infinity;
    for (const [a, b] of sorted) {
      if (b <= end) continue;
      total += b - Math.max(a, end);
      end = b;
    }
    return total;
  }

  /*
   * A part of a parallel group before its group starts.
   */
  type IHeldPart = Omit<
    IAutoMovieSchedulePart,
    "start" | "end" | "status" | "siblings" | "progress"
  >;

  /*
   * A part of a parallel group: where it starts, its placing state and end, and
   * the subjects whose actions it holds.
   */
  interface IAutoMovieSchedulePart {
    /*
     * The part.
     */
    node: IAutoMovieComposition;

    /*
     * Its placement, and a sequence's placing from its progress.
     */
    place?: (start: number) => number;
    advance?: IAdvance;

    /*
     * Its group's start, film seconds.
     */
    start: number;

    /*
     * Its end once placed, film seconds.
     */
    end: number;

    /*
     * Whether it waits, is being placed, or is placed.
     */
    status: AutoMovieSchedulePartStatus;

    /*
     * The subjects of its intents.
     */
    subjects: readonly string[];

    /*
     * The anchors its intents declare.
     */
    anchors: readonly string[];

    /*
     * The names it may refer an anchor by: its `at` parts' anchors, its cuts'
     * `of` and every string its intents' parameters hold.
     */
    references: readonly string[];

    /*
     * Every part of its group, itself included.
     */
    siblings: readonly IAutoMovieSchedulePart[];

    /*
     * How far a sequence part is placed, once a demand placed its leading
     * actions.
     */
    progress?: IAutoMovieScheduleProgress;
  }

  /*
   * How far a sequence is placed: its next part, where that part starts, and the
   * entry its cut waits to name the interrupter of.
   */
  interface IAutoMovieScheduleProgress {
    /*
     * The index of the next part to place.
     */
    next: number;

    /*
     * Where the next part starts, film seconds.
     */
    at: number;

    /*
     * The entry whose cut the next part's leading intent interrupts, if any.
     */
    cut: number | undefined;
  }

  /*
   * A sequence's progress before any part is placed.
   */
  function fresh(start: number): IAutoMovieScheduleProgress {
    return { next: 0, at: start, cut: undefined };
  }

  /*
   * A parallel part's placing state.
   */
  type AutoMovieSchedulePartStatus = "pending" | "placing" | "placed";

  /*
   * The subjects of a composition's intents.
   */
  function subjects(node: IAutoMovieComposition): string[] {
    const out: string[] = [];
    function visit(n: IAutoMovieComposition): void {
      if (n.type === "intent") out.push(n.intent.subject);
      else if (n.type === "at") visit(n.part);
      else n.parts.forEach(visit);
    }
    visit(node);
    return out;
  }

  /*
   * The names a composition may refer an anchor by: the anchor of each `at` part,
   * the `of` of each cut, and every string its intents' parameters hold, where a
   * law names the anchored action it answers. A string that is no anchor's name
   * is read only against the anchors of the parts being placed, so it can at most
   * hold a partner at what they had placed, as a cycle is held.
   */
  function references(node: IAutoMovieComposition): string[] {
    const out: string[] = [];
    function strings(value: unknown): void {
      if (typeof value === "string") out.push(value);
      else if (Array.isArray(value)) value.forEach(strings);
      else if (typeof value === "object" && value !== null)
        Object.values(value).forEach(strings);
    }
    function visit(n: IAutoMovieComposition): void {
      if (n.type === "intent") {
        strings(n.intent.parameters);
        if (n.intent.until?.type === "anchor-event") out.push(n.intent.until.of);
      } else if (n.type === "at") {
        out.push(n.anchor);
        visit(n.part);
      } else n.parts.forEach(visit);
    }
    visit(node);
    return out;
  }

  /*
   * The anchors a composition's intents declare.
   */
  function anchors(node: IAutoMovieComposition): string[] {
    const out: string[] = [];
    function visit(n: IAutoMovieComposition): void {
      if (n.type === "intent") {
        if (n.intent.anchor !== undefined) out.push(n.intent.anchor);
      } else if (n.type === "at") visit(n.part);
      else n.parts.forEach(visit);
    }
    visit(node);
    return out;
  }
}

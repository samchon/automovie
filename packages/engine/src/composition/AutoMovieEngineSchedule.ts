import type {
  IAutoMovieCheckLegality,
  IAutoMovieComposition,
  IAutoMovieEvaluateSchedule,
  IAutoMovieMeasureSchedule,
  IAutoMovieSchedule,
  IAutoMovieScheduleLaws,
  IAutoMovieScheduleEntry,
  IAutoMovieScheduleWalk,
  IAutoMovieScheduleContext,
  IAutoMovieIntent,
} from "@automovie/interface";

import { AutoMovieEngineScheduleWalk } from "./AutoMovieEngineScheduleWalk";
import { AutoMovieEngineSchedulePlace } from "./AutoMovieEngineSchedulePlace";

/** Public operations for Auto Movie Engine Schedule. */
export namespace AutoMovieEngineSchedule {
  /**
   * The first grid instant after a read one that a measured margin does not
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
   * @param at The index of the instant read.
   * @param end The index of the grid's last instant, at least `at`.
   * @param margin How far the checked value may move from its reading at `at`
   *   before it can violate, in the unit `travel` gives; zero or negative
   *   certifies nothing.
   * @param travel The bound on the value's movement from `at` to a later index,
   *   or undefined where none is certified.
   * @returns The least index in `(at, end]` that is not certified, or `end + 1`
   *   when every instant to the end is.
   * @throws {RangeError} When the bound is negative or not a number.
   */
  export function advanceGrid(
    at: number,
    end: number,
    margin: number,
    travel: (from: number, to: number) => number | undefined,
  ): number {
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
   * The schedule at one instant, pure and seekable: the entries active then
   * with their phase, and each subject's latest state snapshot from an entry
   * already ended. Reading any instant in any order gives the same answer.
   *
   * @param schedule The resolved schedule.
   * @param seconds Film seconds.
   * @returns The active entries and the subjects' states.
   */
  export function evaluate(
    schedule: IAutoMovieSchedule,
    seconds: number,
  ): IAutoMovieEvaluateSchedule.IInstant {
    const active: IAutoMovieEvaluateSchedule.IActive[] = [];
    const states: Record<string, unknown> = {};
    const ended: IAutoMovieScheduleEntry[] = [];
    for (const entry of schedule.entries) {
      if (entry.start <= seconds && seconds < entry.end)
        active.push({
          entry,
          local: seconds - entry.start,
          phase: (seconds - entry.start) / (entry.end - entry.start),
        });
      if (entry.end <= seconds && entry.state !== undefined) {
        const at: number = ended.findIndex(
          (other): boolean => other.subject === entry.subject,
        );
        const previous: IAutoMovieScheduleEntry | undefined = ended[at];
        if (previous === undefined) ended.push(entry);
        else if (
          entry.end > previous.end ||
          (entry.end === previous.end && entry.index > previous.index)
        )
          ended[at] = entry;
      }
    }
    for (const entry of ended) states[entry.subject] = entry.state;
    return { seconds, active, states };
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
    const minutes: number = schedule.duration / 60;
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
      ) ?? { start: 0, end: schedule.duration };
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
        idleSeconds: Math.max(0, presence.end - presence.start - busy),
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
      cameraMotionShare: schedule.duration > 0 ? moving / schedule.duration : 0,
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
   * of its duration, the share of one of the events its timing names, or the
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
    const walk: IAutoMovieScheduleWalk.IWalk =
      AutoMovieEngineScheduleWalk.create(laws);
    // A parallel group's parts are placed in declaration order. A law reading
    // a subject another part of its own group holds reads them as placed at
    // the group's start (`IAutoMovieScheduleContext.meeting`); a law reading a
    // subject whose actions a waiting part of another group holds places that
    // part first (`IAutoMovieScheduleContext.demand`): a topological order over
    // the reads, so a production need not declare the read subject's chain
    // before the reader's. A part already being placed when a demand asks for
    // it is a cycle of reads, and so is a part that names an anchor a part
    // being placed has not yet placed, past its leading actions that do not.
    const waiting: IAutoMovieSchedulePart[] = [];
    // The parts being placed, outermost first.
    const placing: IAutoMovieSchedulePart[] = [];
    let demanding: number = 0;
    // A sequence part is placed from where a demand's prefix left it
    // (`IAutoMovieScheduleProgress`), any other part whole.
    function placePart(part: IAutoMovieSchedulePart): number {
      part.status = "placing";
      placing.push(part);
      try {
        if (part.node.type === "sequence") {
          const progress: IAutoMovieScheduleProgress =
            part.progress ?? fresh(part.start);
          part.progress = progress;
          advance(part.node.parts, progress);
          part.end = progress.at;
        } else part.end = place(part.node, part.start);
      } finally {
        placing.pop();
      }
      part.status = "placed";
      waiting.splice(waiting.indexOf(part), 1);
      return part.end;
    }
    // A sequence part waiting on an anchor a part being placed declares has
    // its leading actions that do not wait on it placed now, up to the first
    // that does: a person's actions before the one that answers the anchored
    // action are read as placed (a pick-up before the disarm that answers the
    // take), never as the entry they started from. Returns whether any action
    // was placed.
    function placePrefix(
      part: IAutoMovieSchedulePart,
      readers: readonly IAutoMovieSchedulePart[],
    ): boolean {
      if (part.node.type !== "sequence") return false;
      const progress: IAutoMovieScheduleProgress =
        part.progress ?? fresh(part.start);
      part.progress = progress;
      const from: number = progress.next;
      part.status = "placing";
      placing.push(part);
      ++demanding;
      try {
        advance(
          part.node.parts,
          progress,
          (child: IAutoMovieComposition): boolean =>
            waits(references(child), readers),
        );
      } finally {
        --demanding;
        placing.pop();
        part.status = "pending";
      }
      if (progress.next >= part.node.parts.length) {
        part.status = "placed";
        part.end = progress.at;
        waiting.splice(waiting.indexOf(part), 1);
      }
      return progress.next > from;
    }
    // Whether a composition names an anchor a part being placed declares and
    // has not yet placed (in an `at`, a cut's `of` or its intents' parameters,
    // where a law names the action it answers): placing it now would read an
    // anchor not yet there.
    function waits(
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
    // Within one parallel group each actor reads the other as placed at the
    // group's start, for both roles alike: the innermost part being placed
    // whose group has another part holding the subject names that start.
    walk.meeting = (subject: string): number | undefined => {
      for (let i: number = placing.length - 1; i >= 0; --i) {
        const reader: IAutoMovieSchedulePart = placing[i]!;
        if (
          reader.siblings.some(
            (part: IAutoMovieSchedulePart): boolean =>
              part !== reader && part.subjects.includes(subject),
          )
        )
          return reader.start;
      }
      return undefined;
    };
    // Up to the start of the part that holds a subject's next actions, the
    // subject holds the pose its placed actions end on; a part being placed
    // answers where no waiting one holds the subject (a cycle's partner).
    walk.horizon = (subject: string): number | undefined =>
      (
        waiting.find(
          (part: IAutoMovieSchedulePart): boolean =>
            part.status === "pending" && part.subjects.includes(subject),
        ) ??
        waiting.find(
          (part: IAutoMovieSchedulePart): boolean =>
            part.status === "placing" && part.subjects.includes(subject),
        )
      )?.start;
    // An anchor's own action is placed before the action that reads it.
    walk.demandAnchor = (anchor: string): IAutoMovieScheduleContext.Demand => {
      const next: IAutoMovieSchedulePart | undefined = waiting.find(
        (part: IAutoMovieSchedulePart): boolean =>
          part.status === "pending" && part.anchors.includes(anchor),
      );
      if (next === undefined) return "none";
      ++demanding;
      try {
        placePart(next);
      } finally {
        --demanding;
      }
      return "placed";
    };
    walk.demand = (subject: string): IAutoMovieScheduleContext.Demand => {
      const next: IAutoMovieSchedulePart | undefined = waiting.find(
        (part: IAutoMovieSchedulePart): boolean =>
          part.status === "pending" && part.subjects.includes(subject),
      );
      // A part that waits on an anchor a part being placed declares (`waits`)
      // has only its leading actions that do not wait placed (`placePrefix`);
      // past them the two read each other.
      if (next !== undefined && waits(next.references, placing))
        return placePrefix(next, [...placing]) ? "placed" : "cycle";
      if (next !== undefined) {
        ++demanding;
        try {
          placePart(next);
        } finally {
          --demanding;
        }
        return "placed";
      }
      return demanding > 0 &&
        waiting.some(
          (part: IAutoMovieSchedulePart): boolean =>
            part.status === "placing" && part.subjects.includes(subject),
        )
        ? "cycle"
        : "none";
    };
    // A sequence's parts placed in order from its progress, each from the
    // previous one's end, until one the caller holds back (`until`). The entry
    // an intent's cut interrupts is the first one the next part places, found
    // by that part's leading intent: a demand may place another part's entries
    // among them.
    function advance(
      parts: readonly IAutoMovieComposition[],
      progress: IAutoMovieScheduleProgress,
      until?: (part: IAutoMovieComposition) => boolean,
    ): void {
      for (; progress.next < parts.length; ++progress.next) {
        const part: IAutoMovieComposition = parts[progress.next]!;
        if (until !== undefined && until(part)) return;
        const first: number = walk.entries.length;
        progress.at = place(part, progress.at);
        const leading: IAutoMovieIntent | undefined =
          AutoMovieEngineScheduleWalk.leading(part);
        const own: number = walk.entries.findIndex(
          (e: IAutoMovieScheduleEntry, i: number): boolean =>
            i >= first && e.intent === leading,
        );
        if (progress.cut !== undefined && own >= 0)
          walk.interrupted[progress.cut] = own;
        progress.cut =
          part.type === "intent" &&
          walk.last !== undefined &&
          walk.entries[walk.last]!.intent === part.intent &&
          walk.entries[walk.last]!.cut !== undefined
            ? walk.last
            : undefined;
      }
    }
    function place(node: IAutoMovieComposition, start: number): number {
      if (node.type === "intent")
        return AutoMovieEngineSchedulePlace.intent(walk, node.intent, start);
      if (node.type === "sequence") {
        const progress: IAutoMovieScheduleProgress = fresh(start);
        advance(node.parts, progress);
        return progress.at;
      }
      if (node.type === "parallel") {
        const group: IAutoMovieSchedulePart[] = [];
        for (const part of node.parts) {
          const record: IAutoMovieSchedulePart = {
            node: part,
            start,
            end: start,
            status: "pending",
            subjects: subjects(part),
            anchors: anchors(part),
            references: references(part),
            siblings: group,
          };
          group.push(record);
          waiting.push(record);
        }
        return group.reduce(
          (end: number, part: IAutoMovieSchedulePart): number =>
            Math.max(end, part.status === "placed" ? part.end : placePart(part)),
          start,
        );
      }
      return AutoMovieEngineSchedulePlace.at(walk, node, start, place);
    }
    const end: number = place(composition, 0);
    const sorted: IAutoMovieScheduleEntry[] = [...walk.entries].sort(
      (a: IAutoMovieScheduleEntry, b: IAutoMovieScheduleEntry): number =>
        a.start - b.start || a.index - b.index,
    );
    let duration: number = end;
    for (const entry of walk.entries)
      if (entry.end > duration) duration = entry.end;
    return {
      entries: sorted.map((e: IAutoMovieScheduleEntry) =>
        walk.interrupted[e.index] !== undefined
          ? { ...e, interruptedBy: walk.interrupted[e.index]! }
          : e,
      ),
      duration,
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
   * A part of a parallel group: where it starts, its placing state and end, and
   * the subjects whose actions it holds.
   */
  interface IAutoMovieSchedulePart {
    /*
     * The part.
     */
    node: IAutoMovieComposition;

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

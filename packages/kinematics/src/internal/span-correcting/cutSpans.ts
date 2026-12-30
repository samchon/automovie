import { AutoMovieGeometryDependency } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedSpan,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { distinctSeconds } from "../curve-writing/distinctSeconds";
import { isOneSecond } from "../curve-writing/isOneSecond";
import type { ILocked } from "../joint-keeping/ILocked";
import { statementInterval } from "../least-work/statementInterval";
import type { ITimed } from "../leg-solving/ITimed";
import { looseCoordinates } from "../loose-running/looseCoordinates";
import { releasedCoordinates } from "../loose-running/releasedCoordinates";
import { simulatedIn } from "../loose-running/simulatedIn";
import { needsTime } from "../schedule-setting/needsTime";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { approachOf } from "../target-solving/approachOf";

/**
 * Cut the spans of a check to what one step may move.
 *
 * What an earlier step has finished stays, so a correction grows out of nothing behind it.
 * A span that goes on into a later step is solved up to the cut alone. Behind the cut its
 * correction fades, and the later step starts from there. Only the part connected to a body
 * that must move later waits. What rolling writes, a lock holds or a simulation moves over all of a
 * span is no unknown of it. Where a lock begins inside of a span, that second is solved, so the value at which the
 * coordinate then stands is that of a pose and no further second moves it. A limit of speed or
 * acceleration that every way through the same poses passes is left to the times.
 *
 * @param locked What is locked in the movement that was checked.
 */
export function cutSpans(
  timed: ITimed,
  step: number,
  { spans, violations }: AutoMovieKinematicsBaseChecking.IChecked,
  locked: readonly ILocked[] = [],
): readonly IAutoMovieResolvedSpan[] {
  const { staging, schedule, steps, rolling } = timed;
  const simulated: ReturnType<typeof simulatedIn> = simulatedIn(timed);
  const released: ReturnType<typeof releasedCoordinates> = releasedCoordinates(
    timed,
  );
  const indexOpens = (from: number, to: number): Map<number, IOpen[]> => {
    const byBody: Map<number, IOpen[]> = new Map();
    for (let s: number = from; s < to; ++s)
      for (const one of steps[s]!.stretches) {
        const entry: IOpen = {
          body: one.body,
          start: schedule.seconds[one.from]!,
          end: schedule.seconds[one.to]!,
        };
        let list: IOpen[] | undefined = byBody.get(one.body);
        if (list === undefined) {
          list = [];
          byBody.set(one.body, list);
        }
        list.push(entry);
      }
    return byBody;
  };
  const nowByBody: Map<number, IOpen[]> = indexOpens(step, step + 1);
  const laterByBody: Map<number, IOpen[]> = indexOpens(step + 1, steps.length);

  const writtenByBody: Map<number, Map<number, IAutoMovieMotionInterval[]>> = new Map();
  const addWritten = (
    body: number,
    coordinate: number,
    interval: IAutoMovieMotionInterval,
  ): void => {
    let byCoord: Map<number, IAutoMovieMotionInterval[]> | undefined = writtenByBody.get(body);
    if (byCoord === undefined) {
      byCoord = new Map();
      writtenByBody.set(body, byCoord);
    }
    let list: IAutoMovieMotionInterval[] | undefined = byCoord.get(coordinate);
    if (list === undefined) {
      list = [];
      byCoord.set(coordinate, list);
    }
    list.push(interval);
  };
  for (const one of rolling.written) addWritten(one.body, one.coordinate, one.interval);
  for (const one of released) addWritten(one.body, one.coordinate, one.interval);
  const lockedStartsByBody: Map<number, Map<number, number[]>> = new Map();
  for (const one of locked) {
    addWritten(one.body, one.coordinate, one.interval);
    let byCoord: Map<number, number[]> | undefined = lockedStartsByBody.get(one.body);
    if (byCoord === undefined) {
      byCoord = new Map();
      lockedStartsByBody.set(one.body, byCoord);
    }
    let starts: number[] | undefined = byCoord.get(one.coordinate);
    if (starts === undefined) {
      starts = [];
      byCoord.set(one.coordinate, starts);
    }
    starts.push(one.interval.start);
  }

  /** The coordinates of joints that move by their mechanics, cached per body. */
  const looseByBody: Map<number, ReadonlySet<number>> = new Map();
  const looseOf = (body: number): ReadonlySet<number> => {
    let set: ReadonlySet<number> | undefined = looseByBody.get(body);
    if (set === undefined) {
      set = new Set(looseCoordinates(staging.bodies[body]!));
      looseByBody.set(body, set);
    }
    return set;
  };

  const startsByBody = new Map<number, number[]>();
  function rootStarts(body: number): readonly number[] {
    const found = startsByBody.get(body);
    if (found !== undefined) return found;
    const starts: number[] = [];
    startsByBody.set(body, starts);
    for (const index of timed.reads.bodies[body]!.root) {
      const goal = staging.statements[index]!;
      const frame = goal.frames[1];
      if (
        goal.statement.type !== "goal" || goal.statement.aim.type !== "frame" ||
        goal.statement.approach?.from === undefined ||
        frame?.type !== "fixed" || frame.body !== body || frame.link !== 0 ||
        statementInterval(goal, schedule) === null
      ) continue;
      const from = approachOf(goal)!.from!;
      if (schedule.seconds[from]! < schedule.seconds[goal.from]!)
        starts.push(schedule.seconds[from]!);
    }
    return starts;
  }

  return spans.flatMap((span): readonly IAutoMovieResolvedSpan[] => {
    const own: IOpen[] = [];
    const ownBodies: Set<number> = new Set();
    for (const { body } of span.unknowns) {
      const list: readonly IOpen[] | undefined = nowByBody.get(body);
      if (list === undefined) continue;
      let minStart: number = Infinity;
      let maxEnd: number = -Infinity;
      let hasOverlap: boolean = false;
      for (const one of list) {
        if (!overlapInTime(one, span.interval)) continue;
        hasOverlap = true;
        if (one.start < minStart) minStart = one.start;
        if (one.end > maxEnd) maxEnd = one.end;
      }
      if (hasOverlap) {
        own.push({ body, start: minStart, end: maxEnd });
        ownBodies.add(body);
      }
    }
    if (own.length === 0) return [];
    let start: number = span.interval.start;
    let cut: number = span.interval.end;
    for (const one of own) {
      if (one.start > start) start = one.start;
      if (one.end < cut) cut = one.end;
    }
    if (cut < start) return [];
    const window: IAutoMovieMotionInterval = { start, end: cut };
    const candidates: Int32Array = span.violations.filter((
      index: number,
    ): boolean => {
      const miss: AutoMovieKinematicsBaseChecking.IViolation = violations[index]!;
      return start <= miss.worst && miss.worst <= cut && !needsTime(miss);
    });
    if (candidates.length === 0) return [];

    const pending: number[] = [];
    for (const { body } of span.unknowns) {
      if (ownBodies.has(body)) continue;
      const list: readonly IOpen[] | undefined = laterByBody.get(body);
      if (list !== undefined && list.some((one: IOpen): boolean => overlapInTime(one, window)))
        pending.push(body);
    }
    const waits: ReadonlySet<number> | null = pending.length === 0
      ? null
      : waitingBodies(timed, span, window, violations, pending);
    const mended: Int32Array = waits === null
      ? candidates
      : candidates.filter((index: number): boolean =>
          !violations[index]!.bodies.some((body: number): boolean => waits.has(body)),
        );
    if (mended.length === 0) return [];
    const isWritten = (body: number, coordinate: number): boolean => {
      if (looseOf(body).has(coordinate)) return true;
      const intervals: readonly IAutoMovieMotionInterval[] | undefined = writtenByBody
        .get(body)
        ?.get(coordinate);
      if (intervals === undefined) return false;
      for (const interval of intervals)
        if (interval.start <= start && cut <= interval.end) return true;
      return false;
    };
    // A free body that is simulated during a part of the span has a root that something leads beside it.
    let simChecked: boolean = false;
    let simOwn: ReturnType<typeof simulatedIn> | null = null;
    const isFree = (body: number): boolean => {
      if (!simChecked) {
        simChecked = true;
        if (simulated.length > 0) {
          const ownPhases = simulated.filter(({ phase }) =>
            overlapInTime(schedule.phases[phase]!.interval, window),
          );
          if (ownPhases.length > 0) {
            let allCount: number = 0;
            for (const { interval } of schedule.phases)
              if (interval.start < interval.end && overlapInTime(interval, window))
                ++allCount;
            if (ownPhases.length === allCount) simOwn = ownPhases;
          }
        }
      }
      return simOwn !== null && simOwn.every(({ bodies }) => bodies.includes(body));
    };
    const unknowns: IAutoMovieResolvedSpan["unknowns"] = span.unknowns
      .filter(({ body }: IAutoMovieResolvedPart.IUnknown): boolean => ownBodies.has(body) && !waits?.has(body))
      .map((one) => ({ ...one, root: one.root && !isFree(one.body), coordinates: one.coordinates.filter((
        coordinate,
      ) => !isWritten(one.body, coordinate)) }))
      .filter(({ root, coordinates }) => root || coordinates.length > 0);
    if (unknowns.length === 0) return [];
    const isBegun: boolean = own.every(({ body }) => schedule.seconds[staging.bodies[body]!.from]! < start);
    const isAfter = (second: number): boolean =>
      (isBegun && start > span.interval.start ? second > start && !isOneSecond(second, start) : second >= start);
    // A decision inside a missed hold hands the actual incoming pose and
    // velocity to the next leg. Solving at a later planned release alone
    // leaves that handover on an interpolant which may still penetrate.
    const decision = timed.cut === null ? Infinity : schedule.seconds[timed.cut]!;
    const passesHold = start < decision && decision < cut && mended.some((index) => {
      const { statement, interval } = violations[index]!;
      if (statement < 0 || decision < interval.start || interval.end < decision) return false;
      const relation = staging.statements[statement]!;
      if (relation.statement.type !== "relation") return false;
      const held = statementInterval(relation, schedule);
      return held !== null && held.start < decision && decision <= held.end;
    });
    const lockedStarts: number[] = [];
    if (lockedStartsByBody.size > 0) {
      for (const { body, coordinates } of unknowns) {
        const byCoord: Map<number, number[]> | undefined = lockedStartsByBody.get(body);
        if (byCoord === undefined) continue;
        for (const coordinate of coordinates) {
          const starts: readonly number[] | undefined = byCoord.get(coordinate);
          if (starts === undefined) continue;
          for (const second of starts)
            if (start < second && second < cut) lockedStarts.push(second);
        }
      }
    }
    // When the root sets off, a planted end needs the joint rates that
    // cancel its motion at that instant, even if the worst slip comes later.
    const heldStarts: number[] = [];
    for (const index of mended) {
      const { statement } = violations[index]!;
      if (statement < 0) continue;
      const hold = staging.statements[statement]!;
      if (hold.statement.type !== "relation" || hold.statement.meet !== "frames") continue;
      for (const frame of hold.frames.slice(0, 2)) {
        if (frame.type !== "fixed" || !ownBodies.has(frame.body) || staging.bodies[frame.body]!.fixed) continue;
        for (const second of rootStarts(frame.body)) {
          if (second <= start || cut <= second) continue;
          const active = statementInterval(hold, schedule);
          if (active !== null && active.start < second && second < active.end)
            heldStarts.push(second);
        }
      }
    }
    // What names one instant with a stated second is solved at that one.
    const seconds: readonly number[] = distinctSeconds([
      // What another body reads at the cut is a solved second and never one of a cubic.
      ...(cut < span.interval.end ? [cut] : []),
      ...(passesHold ? [decision] : []),
      ...heldStarts,
      ...span.seconds.filter((second) => isAfter(second) && second <= cut),
      ...lockedStarts,
    ]);
    return [
      {
        ...span,
        interval: { start, end: span.interval.end },
        violated: { start: Math.max(start, span.violated.start), end: Math.min(cut, span.violated.end) },
        violations: mended,
        seconds: seconds.length === 0 ? Float64Array.of(violations[mended[0]!]!.worst) : Float64Array.from(seconds),
        unknowns,
      },
    ];
  });
}

/** The time of one body in one step. */
interface IOpen extends IAutoMovieMotionInterval {
  readonly body: number;
}

/**
 * Only dependencies active before the cut can delay a correction.
 *
 * A wider span can join two intervals through a shared joint. During the first
 * interval a later constraint at that joint need not hold yet. Keep active
 * constraints even when met, and include shared misses with no named statement.
 *
 * @reference [Erleben, contact graphs](https://erleben.github.io/pubs/2004/erleben.04/erleben.04.pdf): independent components of active constraints.
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/src/engine/engine_island.c): group only the movable participants.
 */
function waitingBodies(
  { reads, staging, schedule }: ITimed,
  span: IAutoMovieResolvedSpan,
  window: IAutoMovieMotionInterval,
  violations: readonly AutoMovieKinematicsBaseChecking.IViolation[],
  pending: readonly number[],
): ReadonlySet<number> {
  const slots: Map<number, number> = new Map();
  for (const { body } of span.unknowns) slots.set(body, slots.size);
  const edges: [number, number][] = [];
  function join(bodies: Iterable<number>): void {
    let first: number | undefined;
    for (const body of bodies) {
      const slot: number | undefined = slots.get(body);
      if (slot === undefined) continue;
      if (first === undefined) first = slot;
      else edges.push([first, slot]);
    }
  }
  for (const index of span.statements) {
    const may: readonly IAutoMovieResolvedPart.IUnknown[] = reads.statements[index]!.may;
    if (may.length < 2) continue;
    const active: IAutoMovieMotionInterval | null = statementInterval(
      staging.statements[index]!,
      schedule,
    );
    if (active !== null && overlapInTime(active, window))
      join(may.map(({ body }: IAutoMovieResolvedPart.IUnknown): number => body));
  }
  for (const index of span.violations) {
    const miss: AutoMovieKinematicsBaseChecking.IViolation = violations[index]!;
    if (
      miss.statement < 0 &&
      miss.bodies.length > 1 &&
      overlapInTime(miss.interval, window)
    )
      join(miss.bodies);
  }
  const group: readonly number[] = AutoMovieGeometryDependency.group(
    slots.size,
    edges,
  );
  const blocked: Set<number> = new Set(
    pending.map((body: number): number => group[slots.get(body)!]!),
  );
  const waits: Set<number> = new Set();
  for (const [body, slot] of slots)
    if (blocked.has(group[slot]!)) waits.add(body);
  return waits;
}

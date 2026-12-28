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
  const timesOf = (from: number, to: number): readonly IOpen[] =>
    steps.slice(from, to).flatMap(({ stretches }) =>
      stretches.map((one) => ({
        body: one.body,
        start: schedule.seconds[one.from]!,
        end: schedule.seconds[one.to]!,
      })),
    );
  const now: readonly IOpen[] = timesOf(step, step + 1);
  const later: readonly IOpen[] = timesOf(step + 1, steps.length);

  /** The coordinates of joints that move by their mechanics. */
  const looseOf = (body: number): readonly number[] =>
    looseCoordinates(staging.bodies[body]!);

  return spans.flatMap((span): readonly IAutoMovieResolvedSpan[] => {
    const own: readonly IOpen[] = span.unknowns.flatMap(({ body }) => {
      const parts: readonly IOpen[] = now.filter((one) => one.body === body && overlapInTime(one, span.interval));
      return parts.length === 0
        ? []
        : [
            {
              body,
              start: Math.min(...parts.map(({ start }) => start)),
              end: Math.max(...parts.map(({ end }) => end)),
            },
          ];
    });
    if (own.length === 0) return [];
    const start: number = Math.max(span.interval.start, ...own.map((one) => one.start));
    const cut: number = Math.min(span.interval.end, ...own.map((one) => one.end));
    if (cut < start) return [];
    const window: IAutoMovieMotionInterval = { start, end: cut };
    const candidates: Int32Array = span.violations.filter((
      index: number,
    ): boolean => {
      const miss: AutoMovieKinematicsBaseChecking.IViolation = violations[index]!;
      return start <= miss.worst && miss.worst <= cut && !needsTime(miss);
    });
    if (candidates.length === 0) return [];

    function moves(body: number): boolean {
      return own.some((one: IOpen): boolean => one.body === body);
    }
    const pending: number[] = [];
    for (const { body } of span.unknowns)
      if (
        !moves(body) && later.some((one: IOpen): boolean => one.body === body && overlapInTime(one, window))
      )
        pending.push(body);
    const waits: ReadonlySet<number> | null = pending.length === 0
      ? null
      : waitingBodies(timed, span, window, violations, pending);
    const mended: Int32Array = waits === null
      ? candidates
      : candidates.filter((index: number): boolean =>
          !violations[index]!.bodies.some((body: number): boolean => waits.has(body)),
        );
    if (mended.length === 0) return [];
    const isWritten = (body: number, coordinate: number): boolean =>
      looseOf(body).includes(coordinate) ||
      [...rolling.written, ...released, ...locked].some((one) => one.body === body && one.coordinate === coordinate && one.interval.start <= start && cut <= one.interval.end);
    // A free body that is simulated during a part of the span has a root that something leads beside it.
    const isFree = (body: number): boolean => {
      const own = simulated.filter(({ phase }) => overlapInTime(schedule.phases[phase]!.interval, { start, end: cut }));
      const all = schedule.phases.filter(({ interval }) => interval.start < interval.end && overlapInTime(interval, { start, end: cut }));
      return own.length > 0 && own.length === all.length && own.every((
        { bodies },
      ) => bodies.includes(body));
    };
    const unknowns: IAutoMovieResolvedSpan["unknowns"] = span.unknowns
      .filter(({ body }: IAutoMovieResolvedPart.IUnknown): boolean => moves(body) && !waits?.has(body))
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
    // What names one instant with a stated second is solved at that one.
    const seconds: readonly number[] = distinctSeconds([
      // What another body reads at the cut is a solved second and never one of a cubic.
      ...(cut < span.interval.end ? [cut] : []),
      ...(passesHold ? [decision] : []),
      ...span.seconds.filter((second) => isAfter(second) && second <= cut),
      ...locked
        .filter((one) => unknowns.some(({ body, coordinates }) => body === one.body && coordinates.includes(one.coordinate)))
        .map((one) => one.interval.start)
        .filter((second) => start < second && second < cut),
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

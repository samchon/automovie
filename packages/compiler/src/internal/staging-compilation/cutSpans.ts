import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSpan,
} from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { ILocked } from "./ILocked";
import type { IMovedFrame } from "./IMovedFrame";
import type { ITimed } from "./ITimed";
import { looseLinks } from "./looseLinks";
import { needsTime } from "./needsTime";
import { overlapInTime } from "./overlapInTime";
import { simulatedIn } from "./simulatedIn";

/**
 * Cut the spans of a check to what one step may move.
 *
 * What an earlier step has finished stays, so a correction grows out of nothing behind it.
 * A span that goes on into a later step is solved up to the cut alone. Behind the cut its
 * correction fades, and the later step starts from there. A span that needs a body whose
 * turn has not come waits for it. What rolling writes, a lock holds or a simulation moves over all of a
 * span is no unknown of it. Where a lock begins inside of a span, that second is solved, so the value at which the
 * coordinate then stands is that of a pose and no further second moves it. A limit of speed or
 * acceleration that every way through the same poses passes is left to the times.
 *
 * @param locked What is locked in the movement that was checked.
 * @param moved Frames that are led to where additions want them. The seconds at which these bend are
 *   solved first.
 */
export function cutSpans(
  timed: ITimed,
  step: number,
  { spans, violations }: AutoMovieKinematicsBaseChecking.IChecked,
  locked: readonly ILocked[] = [],
  moved: readonly IMovedFrame[] = [],
): readonly IAutoMovieResolvedSpan[] {
  const { staging, schedule, steps, rolling } = timed;
  const simulated: ReturnType<typeof simulatedIn> = simulatedIn(timed);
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
  const looseOf = (body: number): readonly number[] => {
    const { rig } = staging.bodies[body]!;
    return looseLinks(rig).flatMap((link) =>
      Array.from(
        { length: rig.links[link]!.count },
        (_, index) => rig.links[link]!.first + index,
      ),
    );
  };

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
    const moves = (body: number): boolean => own.some((one) => one.body === body);
    if (
      span.unknowns.some(({ body }) => !moves(body) && later.some((one) => one.body === body && overlapInTime(one, { start, end: cut })))
    )
      return [];

    const mended: Int32Array = span.violations.filter((number) => {
      const { worst } = violations[number]!;
      return start <= worst && worst <= cut && !needsTime(violations[number]!);
    });
    if (mended.length === 0) return [];
    const isWritten = (body: number, coordinate: number): boolean =>
      looseOf(body).includes(coordinate) ||
      [...rolling.written, ...locked].some((one) => one.body === body && one.coordinate === coordinate && one.interval.start <= start && cut <= one.interval.end);
    // A free body that is simulated during a part of the span has a root that something leads beside it.
    const isFree = (body: number): boolean => {
      const own = simulated.filter(({ phase }) => overlapInTime(schedule.phases[phase]!.interval, { start, end: cut }));
      const all = schedule.phases.filter(({ interval }) => interval.start < interval.end && overlapInTime(interval, { start, end: cut }));
      return own.length > 0 && own.length === all.length && own.every((
        { bodies },
      ) => bodies.includes(body));
    };
    const unknowns: IAutoMovieResolvedSpan["unknowns"] = span.unknowns
      .filter(({ body }) => moves(body))
      .map((one) => ({ ...one, root: one.root && !isFree(one.body), coordinates: one.coordinates.filter((
        coordinate,
      ) => !isWritten(one.body, coordinate)) }))
      .filter(({ root, coordinates }) => root || coordinates.length > 0);
    if (unknowns.length === 0) return [];
    const isBegun: boolean = own.every(({ body }) => schedule.seconds[staging.bodies[body]!.from]! < start);
    const isAfter = (second: number): boolean => (isBegun && start > span.interval.start ? second > start : second >= start);
    const seconds: ReadonlySet<number> = new Set([
      ...span.seconds.filter((second) => isAfter(second) && second <= cut),
      // What another body reads at the cut is a solved second and never one of a cubic.
      ...(cut < span.interval.end ? [cut] : []),
      ...locked
        .filter((one) => unknowns.some(({ body, coordinates }) => body === one.body && coordinates.includes(one.coordinate)))
        .map((one) => one.interval.start)
        .filter((second) => start < second && second < cut),
      ...moved
        .filter(({ targets }) => targets.some(({ statement }) => span.statements.includes(statement)))
        .flatMap((one) => one.seconds.filter((second) => isAfter(second) && second <= cut)),
    ]);
    return [
      {
        ...span,
        interval: { start, end: span.interval.end },
        violated: { start: Math.max(start, span.violated.start), end: Math.min(cut, span.violated.end) },
        violations: mended,
        seconds: seconds.size === 0 ? Float64Array.of(violations[mended[0]!]!.worst) : Float64Array.from(seconds).sort(),
        unknowns,
      },
    ];
  });
}

/** The time of one body in one step. */
interface IOpen extends IAutoMovieMotionInterval {
  readonly body: number;
}

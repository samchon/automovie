import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsPoseJoining } from "@automovie/kinematics";

import type { ISolvedKnot } from "./ISolvedKnot";
import type { ITimed } from "./ITimed";
import { stagingFinding } from "./stagingFinding";

/**
 * Join the solved seconds of a span to the difference from the movement below it.
 *
 * It grows out of nothing at the begin of the span and is nothing again at its end. Only
 * where a body begins or ceases to exist nothing has to be joined, and the difference is
 * whole there.
 *
 * A root is joined for each holder by itself, because its axes change with the holder.
 *
 * @param below The movement of all bodies without this span.
 */
export function joinSpan(
  { passes, staging, schedule }: ITimed,
  { interval, unknowns }: Pick<IAutoMovieResolvedSpan, "interval" | "unknowns">,
  below: readonly IAutoMovieResolvedPieces[],
  solved: readonly ISolvedKnot[],
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const joined: IAutoMovieResolvedPieces[] = [];
  const knots: readonly ISolvedKnot[] = [...solved].sort((a, b) => a.second - b.second);
  for (const { body, root, coordinates } of unknowns) {
    const life: IAutoMovieMotionInterval = {
      start: schedule.seconds[staging.bodies[body]!.from]!,
      end: schedule.seconds[staging.bodies[body]!.to]!,
    };
    const within: IAutoMovieMotionInterval = {
      start: Math.max(interval.start, life.start),
      end: Math.min(interval.end, life.end),
    };
    const parts: readonly (readonly [IAutoMovieResolvedPart.IUnknown, IAutoMovieMotionInterval, number])[] = [
      ...(coordinates.length === 0 ? [] : ([[{ body, root: false, coordinates }, within, -1]] as const)),
      ...(root ? holdersOf(below, body, within) : []),
    ];
    for (const [unknown, time, holder] of parts) {
      const first: boolean = time.start === within.start;
      const last: boolean = time.end === within.end;
      // A border between two holders is a solved second and keeps its whole difference.
      const grows: boolean = first && time.start !== life.start;
      const fades: boolean = last && time.end !== life.end;
      const own: readonly ISolvedKnot[] = knots.filter(
        ({ second }) => (grows ? second > time.start : second >= time.start) && (fades ? second < time.end : second <= time.end),
      );
      if (own.length === 0) continue;
      if ((!first && own[0]!.second !== time.start) || (!last && own.at(-1)!.second !== time.end))
        return {
          success: false,
          value: null,
          errors: [
            stagingFinding({
              kind: "unsupported",
              segments: ["bodies", body],
              value: staging.bodies[body]!.id,
              expected: "A correction of a root whose holder changes only where something is solved",
              reason: `The holder of ${staging.bodies[body]!.id} changes between ${time.start} and ${time.end} s, and nothing is solved at that second.`,
              fix: "Let the statement that needs the correction begin or end where the holder changes.",
            }),
          ],
        };
      const holders: Int32Array = new Int32Array(staging.bodies.length).fill(-1);
      holders[body] = holder;
      const ends: AutoMovieKinematicsPoseJoining.IProps["ends"] = [
        endOf(own[0]!.second, time.start),
        endOf(own.at(-1)!.second, time.end),
      ];
      const one: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = passes.joinPoses({
        staging,
        // At a border the entry of the other holder states the root in other axes.
        base: unknown.root ? below.filter((entry) => entry.body !== body || covers(entry.interval, time)) : below,
        unknowns: [unknown],
        holders,
        knots: own.map(({ second, pose }) => ({ second, before: null, after: pose })),
        ends,
      });
      if (!one.success) return one;
      joined.push(...one.value);
    }
  }
  return { success: true, value: joined };
}

/** A knot at the end of the time keeps its difference. Behind any other one it runs out. */
function endOf(knot: number, end: number): AutoMovieKinematicsPoseJoining.IEnd {
  return knot === end ? { type: "kept" } : { type: "nothing", second: end };
}

function covers(outer: IAutoMovieMotionInterval, inner: IAutoMovieMotionInterval): boolean {
  return outer.start <= inner.start && inner.end <= outer.end;
}

function holdersOf(
  below: readonly IAutoMovieResolvedPieces[],
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): readonly (readonly [IAutoMovieResolvedPart.IUnknown, IAutoMovieMotionInterval, number])[] {
  return below
    .filter((one) => one.body === body && one.interval.start < end && start < one.interval.end)
    .map((one) => [
      { body, root: true, coordinates: new Int32Array(0) },
      { start: Math.max(start, one.interval.start), end: Math.min(end, one.interval.end) },
      one.holder,
    ]);
}

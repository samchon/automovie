import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IPassBorder } from "./IPassBorder";
import type { ITimedPass } from "./ITimedPass";
import type { IWay } from "./IWay";
import { findPassBorder } from "./findPassBorder";

/**
 * Let a path go on from one pass of a cycle to the next.
 *
 * The end of a pass and the begin of the next one are one point of the way where both lie at one second and
 * one place. What nothing states there follows from the neighbouring points of both passes, as at any
 * other point, so the way rests only where it begins and where it ends. A corner, a stand and two passes
 * that state a velocity each stay what they are.
 *
 * Only the two passes around a point count for it. So equal passes get equal ways, and one pass more
 * changes only the one before it.
 *
 * @param seconds The second of each moment.
 * @returns The ways in their order, those without such a neighbour as they are.
 */
export function joinPasses(
  staging: IAutoMovieResolvedStaging,
  ways: readonly IWay[],
  seconds: Float64Array,
): readonly IWay[] {
  /** The passes of each path that have a shape of their seconds. */
  const paths: Map<string, ITimedPass[]> = new Map();
  ways.forEach((way, index) => {
    const { address } = staging.statements[way.statement]!;
    if (address.passes.length === 0) return;
    const pass: ITimedPass | null = timePass(staging, way, index, seconds);
    if (pass === null) return;
    const path: string = JSON.stringify(address.path);
    const listed: ITimedPass[] | undefined = paths.get(path);
    if (listed) listed.push(pass);
    else paths.set(path, [pass]);
  });
  const joined: IWay[] = [...ways];
  for (const passes of paths.values()) {
    passes.sort((a, b) => a.from - b.from || a.index - b.index);
    for (let next: number = 1; next < passes.length; ++next) {
      const [before, after] = [passes[next - 1]!, passes[next]!];
      if (before.to !== after.from) continue;
      const border: IPassBorder | null = findPassBorder(
        before,
        after,
        staging.staging.tolerance,
      );
      if (border === null) continue;
      joined[before.index] = endWith(joined[before.index]!, border);
      joined[after.index] = beginWith(joined[after.index]!, border);
    }
  }
  return joined;
}

/** Read the seconds of a way through points, or `null` where these do not shape it from its begin to its end. */
function timePass(
  staging: IAutoMovieResolvedStaging,
  way: IWay,
  index: number,
  seconds: Float64Array,
): ITimedPass | null {
  const { course } = way.course;
  if (
    way.moments === null ||
    way.path.course.type !== "points" ||
    course.type !== "points"
  )
    return null;
  const { from, to, moments } = staging.statements[way.statement]!;
  const [begins, ends] = [seconds[from]!, seconds[to]!];
  const secondsOf = (list: Int32Array): readonly number[] => Array.from(
    list,
    (moment) => seconds[moment]!,
  );
  const points: readonly number[] = secondsOf(way.moments);
  const keys: readonly number[] = course.attitude.type === "keyed"
    ? secondsOf(moments.subarray(-course.attitude.keys.length))
    : [];
  // A pass that is cut short ends on its way, and so does one whose last moment never comes.
  if (
    points.at(-1) !== ends ||
    begins >= ends ||
    ends === Infinity ||
    [...points, ...keys].some((
    second,
  ) => second > ends)
  )
    return null;
  const { points: stated } = way.path.course;
  return {
    index,
    way,
    course,
    from: begins,
    to: ends,
    points,
    keys,
    first: stated.length > 1 ? stated[0]! : null,
  };
}

/** Give the last point of a pass what it shares with the next one. */
function endWith(way: IWay, { velocity, rate }: IPassBorder): IWay {
  const { course } = way.course;
  if (course.type !== "points") return way;
  const { points, attitude } = course;
  return {
    ...way,
    course: {
      ...way.course,
      course: {
        ...course,
        points: velocity === null
          ? points
          : [
              ...points.slice(0, -1),
              { ...points.at(-1)!, velocity: velocity.before },
            ],
        attitude: rate === null || attitude.type !== "keyed"
          ? attitude
          : {
              ...attitude,
              keys: [
                ...attitude.keys.slice(0, -1),
                { ...attitude.keys.at(-1)!, rate: rate.before },
              ],
            },
      },
    },
  };
}

/** Give the begin of a pass what it shares with the one before. */
function beginWith(way: IWay, { velocity, rate }: IPassBorder): IWay {
  const { course, start } = way.course;
  if (course.type !== "points") return way;
  const { attitude } = course;
  return {
    ...way,
    course: {
      ...way.course,
      start: velocity === null ? start : { ...start, rate: velocity.after },
      course: rate === null || attitude.type !== "keyed"
        ? course
        : {
            ...course,
            attitude: {
              ...attitude,
              keys: [
                { ...attitude.keys[0]!, rate: rate.after },
                ...attitude.keys.slice(1),
              ],
            },
          },
    },
  };
}

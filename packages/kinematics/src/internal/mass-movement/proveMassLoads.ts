import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBearingReader } from "./IBearingReader";
import type { IMassLoad } from "./IMassLoad";

/**
 * Find a reserve that loads keep together with everything that is as near to them as a
 * force and a moment say.
 *
 * What contacts can give is convex, also with the centre moved by the reserve. So it
 * holds for the hull of the loads when it holds at each of them. A ball lies in the hull
 * of the six points at `sqrt(3)` times its size on the axes, and a pair out of two balls
 * is the middle of twice each. So each load is asked at twelve places around it.
 *
 * @param needed Metres below which the exact reserve is of no use. The first one below it ends the search and is given.
 */
export function proveMassLoads(
  { read }: IBearingReader,
  loads: readonly IMassLoad[],
  about: Vector,
  force: number,
  moment: number,
  needed: number = -Infinity,
): IAutoMovieStagingResult<number> {
  const push: number = 2 * Math.sqrt(3) * force;
  const turn: number = 2 * Math.sqrt(3) * moment;
  let least: number = Infinity;
  for (const load of loads)
    for (const near of push === 0 && turn === 0 ? [load] : surround(load, push, turn)) {
      const reserve: IAutoMovieStagingResult<number> = read(near, about);
      if (!reserve.success || reserve.value === -Infinity) return reserve;
      least = Math.min(least, reserve.value);
      if (least < needed) return { success: true, value: least };
    }
  return { success: true, value: least };
}

function surround({ force, moment }: IMassLoad, push: number, turn: number): readonly IMassLoad[] {
  return (["x", "y", "z"] as const).flatMap((axis) => [-1, 1].flatMap((side) => [
    { force: { ...force, [axis]: force[axis] + side * push }, moment },
    { force, moment: { ...moment, [axis]: moment[axis] + side * turn } },
  ]));
}

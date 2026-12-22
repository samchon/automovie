import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IBearing } from "./IBearing";

/** The step of a one-sided difference that rounding and curvature disturb least, seconds. */
const STEP: number = Math.cbrt(Number.EPSILON);

/**
 * Read how far the supports that carry a trunk have turned since it came onto them.
 *
 * After a support has let go, its last turn stays.
 *
 * @returns The turn and its radians per second in the world. `undefined` where
 *   no support of the trunk moves.
 */
export function prepareCarriedTurn(
  bearings: readonly IBearing[],
): ((second: number, left: boolean) => { turn: IAutoMovieQuaternion; spin: IAutoMovieVector3 }) | undefined {
  const riding: readonly IBearing[] = bearings.filter(({ limb, carried }: IBearing): boolean => !limb && carried !== undefined);
  if (!riding.length) return undefined;
  return (second: number, left: boolean) => {
    let turn: IAutoMovieQuaternion = Q.identity();
    let spin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const { start, end, carried } of riding) {
      if (second < start || (left && second === start)) continue;
      const at: number = Math.min(second, end);
      const limit: boolean = left || at === end;
      turn = Q.multiply(Q.multiply(carried!(at, limit).rotation, Q.inverse(carried!(start, false).rotation)), turn);
      if (second > end || (second === end && !left)) continue;
      const from: number = left ? Math.max(start, at - STEP) : at;
      const to: number = left ? at : Math.min(end, at + STEP);
      spin = from < to ? spinBetween(carried!(from, false).rotation, carried!(to, true).rotation, to - from) : spin;
    }
    return { turn, spin };
  };
}

/** The mean radians per second from one attitude to the next by the shorter turn. */
function spinBetween(from: IAutoMovieQuaternion, to: IAutoMovieQuaternion, seconds: number): IAutoMovieVector3 {
  const moved: IAutoMovieQuaternion = Q.multiply(to, Q.inverse(from));
  const axis: IAutoMovieVector3 = V.scale(moved, moved.w < 0 ? -1 : 1);
  const sine: number = V.length(axis);
  return sine === 0 ? axis : V.scale(axis, 2 * Math.atan2(sine, Math.abs(moved.w)) / (sine * seconds));
}

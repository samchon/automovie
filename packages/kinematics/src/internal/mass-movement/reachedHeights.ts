import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelFrame } from "./ILevelFrame";

/**
 * Find the least and the greatest height that the chains to the contacts allow a mass over a
 * level place, or `null` when none bounds it.
 *
 * A chain of the length `s` keeps the mass in a ball. At the distance `d` to the side of its middle
 * that leaves the heights within `sqrt(s² - d²)` of it, whatever the chain is made of. One that
 * does not get there at any height bounds none, because the pose that is asked of it tells that.
 *
 * @param place Level place of the mass in the axes of `frame`. Its height is not read.
 * @returns Both heights in those axes. The least one lies over the other where two chains have no height in common.
 */
export function reachedHeights(
  reaches: readonly AutoMovieKinematicsMassMovement.IReach[] | undefined,
  second: number,
  side: AutoMovieCompilerSide,
  place: IAutoMovieVector3,
  { enter }: Pick<ILevelFrame, "enter">,
): readonly [least: number, most: number] | null {
  let [least, most]: [number, number] = [-Infinity, Infinity];
  const values: Float64Array = new Float64Array(3);
  for (const { middle, span, fixed } of reaches ?? []) {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      middle,
      second,
      side,
      values,
    );
    const { x, y, z }: IAutoMovieVector3 = enter({
      x: values[0]!,
      y: values[1]!,
      z: values[2]!,
    });
    const [ahead, across]: readonly [number, number] = fixed
      ? [place.x - x, place.z - z]
      : [0, 0];
    const left: number = span * span - (ahead * ahead + across * across);
    if (left < 0) continue;
    const half: number = Math.sqrt(left);
    [least, most] = [Math.max(least, y - half), Math.min(most, y + half)];
  }
  return most < Infinity ? [least, most] : null;
}

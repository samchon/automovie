import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelFrame } from "./ILevelFrame";

/**
 * Find how low a mass gets over a level place before one of its chains folds no farther, or
 * `-Infinity` where none says that.
 *
 * A chain that folds to the length `s` keeps the mass out of a ball. At the distance `d` to the side
 * of its middle that is `sqrt(s^2 - d^2)` over it. Beside the ball the mass gets past it.
 *
 * It holds for a root that keeps its attitude. One that bends forward brings its hips behind the
 * mass, and gets lower. So it says how deep a landing may go, and refuses no height that is wanted.
 *
 * @param place Level place of the mass in the axes of `frame`. Its height is not read.
 */
export function foldedHeight(
  reaches: readonly AutoMovieKinematicsMassMovement.IReach[] | undefined,
  second: number,
  side: AutoMovieCompilerSide,
  place: IAutoMovieVector3,
  { enter }: Pick<ILevelFrame, "enter">,
): number {
  let lowest: number = -Infinity;
  const values: Float64Array = new Float64Array(3);
  for (const { middle, folded, fixed } of reaches ?? []) {
    if (folded === undefined || !fixed) continue;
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
    const [ahead, across]: readonly [number, number] = [
      place.x - x,
      place.z - z,
    ];
    const left: number = folded * folded - (ahead * ahead + across * across);
    if (left > 0) lowest = Math.max(lowest, y + Math.sqrt(left));
  }
  return lowest;
}

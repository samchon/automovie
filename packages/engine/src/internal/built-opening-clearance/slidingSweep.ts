import type {
  IAutoMovieMovablePanel,
  IAutoMoviePlanarPoint,
  IAutoMovieTravelMotionPrismatic,
  IAutoMovieVector3,
} from "@automovie/interface";
import { transformDirection } from "../matrix/matrix4/transformDirection";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";
import { AXIS_TOLERANCE } from "./AXIS_TOLERANCE";
import type { ILeaf } from "./ILeaf";
import type { IPiece } from "./IPiece";
import type { Sweep } from "./Sweep";
import { leafAtRest } from "./leafAtRest";
import { lineCrossings } from "./lineCrossings";
import { nearestRest } from "./nearestRest";
import { polygonsMeet } from "./polygonsMeet";
import { rangesMeet } from "./rangesMeet";

/*
 * The exact sweep of a prismatic panel along a horizontal world axis, or null
 * when the axis leans.
 *
 * The leaf translates by `d` times the world image of the unit local axis, so a
 * leaf vertex runs along a line into the hull's edges and a hull vertex, seen
 * from the leaf, runs back along the same line into the leaf's edges. Each
 * meeting is one line and segment intersection in closed form.
 */
export function slidingSweep(
  base: readonly number[],
  panel: IAutoMovieMovablePanel,
  motion: IAutoMovieTravelMotionPrismatic,
): Sweep | null {
  const step: IAutoMovieVector3 = transformDirection(
    base,
    normalize(motion.axis),
  );
  if (Math.abs(step.y) > AXIS_TOLERANCE * length(step))
    return null;
  const forward: IAutoMoviePlanarPoint = { x: step.x, y: step.z };
  const backward: IAutoMoviePlanarPoint = { x: -step.x, y: -step.z };
  const leaf: ILeaf = leafAtRest(base, panel);
  const { min, max } = motion;
  return (piece: IPiece): number | null => {
    if (!rangesMeet(leaf, piece)) return null;
    if (polygonsMeet(leaf.polygon, piece.hull)) return 0;
    const travels: number[] = [
      ...leaf.polygon.flatMap((vertex: IAutoMoviePlanarPoint): number[] =>
        lineCrossings(vertex, forward, piece.hull),
      ),
      ...piece.hull.flatMap((vertex: IAutoMoviePlanarPoint): number[] =>
        lineCrossings(vertex, backward, leaf.polygon),
      ),
    ].filter((travel: number): boolean => min <= travel && travel <= max);
    return nearestRest(travels);
  };
}

import {
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClipNeighbour } from "./IClipNeighbour";
import { weighClipNeighbours } from "./weighClipNeighbours";

/**
 * The turning speed of an attitude in the axes that it is stated in, radians per second:
 * the rate of the parabola through the rotation vectors to its neighbours.
 *
 * @param index The attitude whose rate is asked.
 */
export function measureClipTurning(
  turn: (index: number) => IAutoMovieQuaternion,
  index: number,
  neighbours: readonly IClipNeighbour[],
): IAutoMovieVector3 {
  const weights: readonly number[] = weighClipNeighbours(neighbours);
  return neighbours.reduce<IAutoMovieVector3>((
    sum,
    { index: there, from },
    order,
  ) => {
    const here: IAutoMovieQuaternion = Q.inverse(turn(from));
    const vector: IAutoMovieVector3 = AutoMovieGeometryRotationOperations.rotationVectorLog(Q.multiply(turn(there), here));
    // Over the seam of a recording that repeats, the whole pass has turned.
    const carried: IAutoMovieVector3 = from === index ? vector : Q.rotateVector(Q.multiply(turn(index), here), vector);
    return V.addScaled(sum, carried, weights[order]!);
  }, { x: 0, y: 0, z: 0 });
}

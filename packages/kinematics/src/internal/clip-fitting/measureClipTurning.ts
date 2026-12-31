import {
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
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
  weights = weighClipNeighbours(neighbours),
): IAutoMovieVector3 {
  let anchor = -1;
  let inverse: IAutoMovieQuaternion | undefined;
  return neighbours.reduce<IAutoMovieVector3>((
    sum,
    { index: there, from },
    order,
  ) => {
    if (from !== anchor || !inverse) {
      inverse = AutoMovieGeometryQuaternion.inverse(turn(from));
      anchor = from;
    }
    const here = inverse;
    const vector: IAutoMovieVector3 = AutoMovieGeometryRotationOperations.rotationVectorLog(AutoMovieGeometryQuaternion.multiply(turn(there), here));
    // Over the seam of a recording that repeats, the whole pass has turned.
    const carried: IAutoMovieVector3 = from === index ? vector : AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.multiply(turn(index), here), vector);
    return AutoMovieGeometryVector3.addScaled(sum, carried, weights[order]!);
  }, { x: 0, y: 0, z: 0 });
}

import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWrench } from "./IWrench";

/**
 * Add a wrench to another one, times a factor.
 *
 * @param from Where the point about which the added moment is taken lies, as seen from the
 * point of the sum.
 */
export function addWrench(
  sum: IWrench,
  { force, moment }: IWrench,
  factor: number,
  from: IAutoMovieVector3,
): IWrench {
  const { add, addScaled, cross } = AutoMovieGeometryVector3;
  return {
    force: addScaled(sum.force, force, factor),
    moment: addScaled(sum.moment, add(moment, cross(from, force)), factor),
  };
}

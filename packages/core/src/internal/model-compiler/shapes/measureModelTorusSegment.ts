import type { IAutoMovieModelShapeTorus } from "@automovie/interface";

import type { IModelTorusDivision } from "./IModelTorusDivision";
import { divideModelTorus } from "./divideModelTorus";

/**
 * Length of each straight segment of a torus along its centre line, metres: the
 * run a hand finds straight on a gymnast's ring or a hoop.
 *
 * It is the chord between two of the circle's corners, the length of a geometry
 * between two points in MuJoCo `da8449a12f` (`mjCGeom::Compile`,
 * `src/user/user_objects.cc`).
 *
 * @throws {Error} If its arc is no part of a circle or a step is too wide.
 */
export function measureModelTorusSegment(
  shape: IAutoMovieModelShapeTorus,
): number {
  const { reach, step }: IModelTorusDivision = divideModelTorus(shape);
  return 2 * reach * Math.sin(step / 2);
}

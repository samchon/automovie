import type {
  IAutoMovieConstructionParallelAxis,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { AutoMovieCoreViewOutline } from "../../../geometry/surface/AutoMovieCoreViewOutline";
import { copy } from "./copy";
import { create } from "./create";

/**
 * Prepare the source axis from its metre declaration.
 *
 * The declaration is kept for serialization.
 */
export function from(
  declaration: IAutoMovieConstructionParallelAxis,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  const original: IAutoMovieConstructionParallelAxis = copy(declaration);
  const axis: IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> = create(
    {
      x: AutoMovieCoreViewOutline.scale(original.origin.x, 1000, 1000),
      y: AutoMovieCoreViewOutline.scale(original.origin.y, 1000, 1000),
      z: AutoMovieCoreViewOutline.scale(original.origin.z, 1000, 1000),
    },
    [original.u.x, original.u.y, original.u.z],
    [original.v.x, original.v.y, original.v.z],
  );
  return !axis.success
    ? axis
    : { success: true, value: { ...axis.value, parallel: original } };
}

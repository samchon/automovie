import type {
  IAutoMovieConstructionParallelAxis,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import { AutoMovieGeometryViewOutline } from "../../../geometry/surface/AutoMovieGeometryViewOutline";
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
      x: AutoMovieGeometryViewOutline.scale(original.origin.x, 1000, 1000),
      y: AutoMovieGeometryViewOutline.scale(original.origin.y, 1000, 1000),
      z: AutoMovieGeometryViewOutline.scale(original.origin.z, 1000, 1000),
    },
    [original.u.x, original.u.y, original.u.z],
    [original.v.x, original.v.y, original.v.z],
  );
  return !axis.success
    ? axis
    : { success: true, value: { ...axis.value, parallel: original } };
}

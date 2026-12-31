import type {
  IAutoMovieConstructionParallelAxis,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import { copy } from "./copy";
import { create } from "./create";
import { scaleOrigin } from "./scaleOrigin";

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
    scaleOrigin(original.origin, 1000),
    [original.u.x, original.u.y, original.u.z],
    [original.v.x, original.v.y, original.v.z],
  );
  return !axis.success
    ? axis
    : { ...axis, value: { ...axis.value, parallel: original } };
}

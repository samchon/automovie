import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";
import { prepareOriginAxis } from "../engineViewParallelAxis/prepareOriginAxis";

/**
 * Level plane at each world height, its origin on a horizontal path.
 *
 * The origin `(x(s), s, z(s))` follows both outlines while `u = +X` and `v =
 * +Z`.
 */
export function level(
  x: IAutoMovieViewPart.IOutline,
  z: IAutoMovieViewPart.IOutline,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  return prepareOriginAxis("level", { x, y: null, z }, [1, 0, 0], [0, 0, 1]);
}

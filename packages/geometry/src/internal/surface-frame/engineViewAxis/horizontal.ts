import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import { fixedAxis } from "./fixedAxis";

/** Level plane at each world height, the framed twin of an unframed layer. */
export function horizontal(): IAutoMovieViewAxis.IAxis {
  return fixedAxis([0, 0, 0], [1, 0, 0], [0, 0, 1]);
}

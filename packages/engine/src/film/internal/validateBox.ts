import { IAutoMoviePropBox } from "@automovie/interface";
import type { IAutoMovieViolationCollector } from "@automovie/interface";
import { propBoxAxisIsSound } from "./propBoxAxisIsSound";

/*
 * Report every axis of a declared box that is not a positive extent.
 */
export function validateBox(
  box: IAutoMoviePropBox,
  path: string,
  out: IAutoMovieViolationCollector,
): void {
  for (const axis of ["x", "y", "z"] as const)
    if (!propBoxAxisIsSound(box, axis))
      out.push(
        "range",
        `${path}.${axis}`,
        `${axis} bounds must have min < max`,
        { min: box.min[axis], max: box.max[axis] },
      );
}

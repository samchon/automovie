import type { IAutoMovieVector3 } from "@automovie/interface";

import { addXpbdMatrix3 } from "./addXpbdMatrix3";
import { solveXpbdMatrix3 } from "./solveXpbdMatrix3";

/** Solve the summed point or angular inverse-mass system, or return null if singular. */
export function solveXpbdCombinedMassMatrix(
  left: number[],
  right: number[],
  target: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  return solveXpbdMatrix3(addXpbdMatrix3(left, right), target);
}

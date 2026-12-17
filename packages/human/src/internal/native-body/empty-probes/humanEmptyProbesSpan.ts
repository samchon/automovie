import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

/**
 * The length of a family's fields' station domain, mm.
 */
export function humanEmptyProbesSpan(
  family: IAutoMovieHumanConicLoft.IFamily,
): number {
  return family.knots.at(-1)! - family.knots[0]!;
}

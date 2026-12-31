import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieRig } from "@automovie/interface";

/**
 * Hinges in a row, each on the link of the one before, with one coordinate `turn` that rests at 0.
 *
 * @param hinges Ids of the joints, from the root on.
 * @param limits Greatest rates of each. Absent, it has none.
 */
export function createRowRig(
  id: string,
  hinges: readonly string[],
  limits: { readonly speed?: number; readonly acceleration?: number } = {},
): IAutoMovieRig {
  return testInputs.createRowRig(id, hinges, limits);
}

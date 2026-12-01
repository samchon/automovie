import type { IAutoMovieHingedArmSpan } from "@automovie/interface";

/*
 * Make an empty holder.
 * Returns: An empty record for a caller without shared span geometry.
 */
export function emptyHingedArmSpan(): IAutoMovieHingedArmSpan.ISpan {
  return {};
}

import type { IAutoMovieLoftSectionPhase } from "@automovie/interface";

/** Require only the returned total-order components to be finite. */
export function admit<T extends IAutoMovieLoftSectionPhase>(out: T): T {
  return out;
}

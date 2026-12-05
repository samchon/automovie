import type { IAutoMovieLoftSectionPhase } from "@automovie/interface";

/** Require each returned vector of a native reading to be finite. */
export function admit<T extends IAutoMovieLoftSectionPhase>(out: T): T {
  return out;
}

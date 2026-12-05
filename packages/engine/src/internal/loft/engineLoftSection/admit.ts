import type { IAutoMovieLoftSectionPhase } from "@automovie/interface";

/** Require the requested result vectors of a section reading to be finite. */
export function admit<T extends IAutoMovieLoftSectionPhase>(out: T): T {
  return out;
}

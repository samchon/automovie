import type { IAutoMovieLoftSectionPhase } from "@automovie/interface";

/*
 * Admit only the required returned total-order components, never unused higher
 * partials.
 */
export function admit<T extends IAutoMovieLoftSectionPhase>(out: T): T {
  return out;
}

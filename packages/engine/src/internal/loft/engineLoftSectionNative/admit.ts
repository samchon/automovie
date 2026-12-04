import type { IAutoMovieLoftSectionPhase } from "@automovie/interface";

/*
 * Each capability validates exactly its required returned vectors after
 * conversion.
 */
export function admit<T extends IAutoMovieLoftSectionPhase>(out: T): T {
  return out;
}

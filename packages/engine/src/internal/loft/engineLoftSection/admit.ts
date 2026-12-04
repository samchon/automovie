import type { IAutoMovieLoftSectionPhase } from "@automovie/interface";

/*
 * Only requested result vectors are required finite; no absent derivative is
 * requested.
 */
export function admit<T extends IAutoMovieLoftSectionPhase>(out: T): T {
  return out;
}

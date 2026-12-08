import type { IAutoMovieSecondaryChain } from "@automovie/interface";

/**
 * A refusal of a chain outside the oscillator's domain.
 */
export function refuse(reason: string): IAutoMovieSecondaryChain.IFailure {
  return { success: false, reason };
}

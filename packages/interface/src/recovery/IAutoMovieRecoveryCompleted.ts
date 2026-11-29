import type { IAutoMovieRecoveryOutcome } from "..";

/**
 * A finished operation with usable caller-owned output, including partial
 * coverage. Neither complete coverage nor a returned value certifies visual
 * fidelity.
 */
export interface IAutoMovieRecoveryCompleted<
  T,
> extends IAutoMovieRecoveryOutcome {
  /** Complete qualifies declared coverage only; partial retains usable output. */
  success: true;

  /**
   * `complete` when the declared coverage is met, `partial` when some coverage
   * is missing but the output is usable.
   */
  type: "complete" | "partial";

  /** Caller-owned output without a visual quality certificate. */
  value: T;
}

import type { IAutoMovieRecoveryOutcome } from "..";

/** Terminated operation without a usable value. */
export interface IAutoMovieRecoveryTerminated extends IAutoMovieRecoveryOutcome {
  /**
   * Refusal declines the requested operation; failure and cancellation return
   * no usable value.
   */
  success: false;

  /**
   * `refused` when the operation was declined, `failed` when it broke, and
   * `cancelled` when it stopped cooperatively.
   */
  type: "refused" | "failed" | "cancelled";
}

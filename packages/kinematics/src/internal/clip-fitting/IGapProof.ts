import type { IClipSpent } from "./IClipSpent";

/** What is known of the gaps between the samples. */
export interface IGapProof {
  /** Seconds at which further samples are needed. */
  readonly open: readonly number[];

  /** What each gap already takes from the tolerance, half of it at most. A cut takes nothing. */
  readonly spent: readonly IClipSpent[];

  /** The sample numbers on both sides of gaps that cannot be refined any further. */
  readonly retained: ReadonlySet<number>;

  /** Whether a gap lacks a residual bound or ran out of time or samples without a proof. */
  readonly isUndecided: boolean;
}

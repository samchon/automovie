import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** A refusal, interruption or incomplete measurement reported by recovery. */
export type IAutoMovieRecoveryError = IAutoMovieErrorBase<
  "recovery",
  | "coverage"
  | "refused"
  | "failed"
  | "cancelled"
  | "conic-fit"
  | "chart-transport"
  | "saved-section-binding"
  | "boundary-network-refused"
  | "chart-fit-refused"
>;

/** A preparation ran and failed: an exit, a timeout or a missing report. */
export interface IHumanSkinPrepareRunFailure {
  /** Discriminates a failed preparation. */
  success: false;

  /** Distinguishes a failed preparation from a capability gap. */
  type: "run";

  /** Child boundary that refused this run. */
  stage?: "spawn" | "timeout" | "exit" | "report";

  /** The exit, timeout or report failure. */
  message: string;
}

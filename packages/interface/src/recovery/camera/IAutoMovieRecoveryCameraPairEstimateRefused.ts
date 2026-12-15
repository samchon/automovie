import type { IAutoMovieRecoveryCameraConsensus } from "../..";
import type { IAutoMovieRecoveryCameraPairEstimate } from "./IAutoMovieRecoveryCameraPairEstimate";

/** The observation retained its measurements but failed camera qualification. */
export interface IAutoMovieRecoveryCameraPairEstimateRefused
  extends IAutoMovieRecoveryCameraPairEstimate.IObservations {
  /** The observation does not qualify a relative pose. */
  success: false;

  /** One or more failed qualifications in evaluation order. */
  refusalReasons: [string, ...string[]];

  /** Attempted consensus, or `null` with fewer than eight tentative matches. */
  consensus: IAutoMovieRecoveryCameraConsensus | null;

  /** No pose passed all qualification checks. */
  pose: null;
}

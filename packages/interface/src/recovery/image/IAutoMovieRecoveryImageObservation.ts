import type { IAutoMovieRecoveryImageObservationView } from "./IAutoMovieRecoveryImageObservationView";

/**
 * Record the measured silhouette of every supplied view. Outlines give every
 * edge, with parts, holes and edges cut by the frame. Rows give the outer
 * extent of the foreground at each pixel row. Both describe the silhouette in
 * the supplied camera, with no inferred material correspondence between views.
 */
export interface IAutoMovieRecoveryImageObservation {
  /** Identity of the fixed object asserted by the acquisition caller. */
  objectId: string;

  /**
   * Identity of the common right-handed millimetre frame supplied at capture.
   */
  frame: string;

  /** Evidence category retained from acquisition. */
  cohort: "analytic" | "photograph" | "inconsistent-stress";

  /** Foreground rule applied to obtain these outlines and rows. */
  method: "fixed-background-channel-distance-v1";

  /**
   * Measured views in the input order, with copied chart data and their owned
   * outlines and rows.
   */
  views: IAutoMovieRecoveryImageObservationView[];
}

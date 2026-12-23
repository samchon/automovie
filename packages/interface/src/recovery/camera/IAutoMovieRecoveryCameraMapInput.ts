import type { IAutoMovieRecoveryCameraBudget } from "./IAutoMovieRecoveryCameraBudget";
import type { IAutoMovieRecoveryCameraMapBudget } from "./IAutoMovieRecoveryCameraMapBudget";
import type { IAutoMovieRecoveryCameraMapPolicy } from "./IAutoMovieRecoveryCameraMapPolicy";
import type { IAutoMovieRecoveryCameraPairInput } from "./IAutoMovieRecoveryCameraPairInput";
import type { IAutoMovieRecoveryCameraPolicy } from "./IAutoMovieRecoveryCameraPolicy";
import type { IAutoMovieRecoveryCameraView } from "./IAutoMovieRecoveryCameraView";

/**
 * Two or more fixed RGB8 views of one asserted rigid scene, each with supplied
 * corrected pinhole intrinsics. The order of the views does not matter. Keep
 * each borrowed raster unchanged until the synchronous call returns.
 */
export interface IAutoMovieRecoveryCameraMapInput {
  /** Resident camera-map schema. */
  schema: "automovie-recovery-camera-map-input-v1";

  /** Nonblank identity of the asserted common scene. */
  objectId: string;

  /** Caller assertion that the views observe a single fixed scene. */
  rigidity: IAutoMovieRecoveryCameraPairInput["rigidity"];

  /** Acquisition cohort retained in the output evidence. */
  cohort: IAutoMovieRecoveryCameraPairInput["cohort"];

  /**
   * Views with unique IDs and exact RGB8 populations.
   *
   * @minItems 2
   */
  views: IAutoMovieRecoveryCameraView[];

  /**
   * Indices of the view pair to start from. The first is the reference camera
   * of the result, and the second stands at its unit baseline. Only the
   * component of this pair is built. Without it, every pair with enough
   * matches is measured and the one that fixes its points best starts.
   */
  seedViews?: readonly [number, number] | undefined;

  /**
   * Operating point for feature extraction, appearance matching, and two-view
   * qualification.
   */
  seedPolicy: IAutoMovieRecoveryCameraPolicy;

  /**
   * Limits for the pixels of any one pair, feature work per view, descriptor
   * comparisons per pair, and pair qualification.
   */
  seedBudget: IAutoMovieRecoveryCameraBudget;

  /**
   * Operating thresholds for point geometry, resection of further views, and
   * joint pixel reprojection.
   */
  policy: IAutoMovieRecoveryCameraMapPolicy;

  /** Aggregate map limits and bounded work for resection and joint refinement. */
  budget: IAutoMovieRecoveryCameraMapBudget;
}

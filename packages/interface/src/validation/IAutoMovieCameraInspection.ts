import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieCameraInspectionMeasuredOcclusion } from "./IAutoMovieCameraInspectionMeasuredOcclusion";
import type { IAutoMovieCameraInspectionUngradedOcclusion } from "./IAutoMovieCameraInspectionUngradedOcclusion";
import type { IAutoMovieCameraInspectionWitnessedOcclusion } from "./IAutoMovieCameraInspectionWitnessedOcclusion";

/**
 * Visibility evidence for one explicitly required subject in one delivered
 * frame.
 */
export interface IAutoMovieCameraInspection {
  /**
   * Conservative framing grade of the full placed, camera-visible extent: whole
   * exclusion, a crossed frame side, or possible overlap inside the frame.
   */
  framing: IAutoMovieCameraInspection.Framing;

  /**
   * Source-authored maximum occluded fraction, inclusive and in [0, 1].
   *
   * @minimum 0
   * @maximum 1
   */
  maxOcclusionRatio?: number;

  /** Checked rays that meet the subject's admitted surface. */
  witnesses?: IAutoMovieCameraInspection.IWitnesses;

  /** Counts from matching pictures of the subject alone and of the whole scene. */
  pixels?: IAutoMovieCameraInspection.IPixels;
}

/** Related observations and grades for a single subject and frame. */
export namespace IAutoMovieCameraInspection {
  /**
   * Bounds exclusion by a side or depth plane, bounds crossing a side plane of
   * the frame, possible overlap inside all four side planes, or missing
   * evidence.
   */
  export type Framing =
    | "outside"
    | "before-near"
    | "past-far"
    | "crosses-side"
    | "possible"
    | "unavailable";

  /** Evidence from rays through the actual delivery projection. */
  export interface IWitnesses {
    /** Rays that met an admitted opaque blocker before a subject surface. */
    blocked: number;

    /** Rays that met the subject with no potential intervening surface found. */
    clear: number;

    /** Rays that met the subject but could not establish depth order. */
    uncertain?: number;

    /** Camera-visible blocker hit in world metres, when available. */
    blocker?: IAutoMovieVector3;

    /** Inspection path of the mesh at `blocker`. */
    blockerPath?: string;
  }

  /**
   * Samples of two pictures with one pose, projection and clipping: the subject
   * alone and the whole scene. A small subject is sampled finer than the
   * delivered raster, so only the share of both numbers tells how much is seen.
   */
  export interface IPixels {
    /** Samples that show the subject alone. */
    isolated: number;

    /** Those of them that still show it in the whole scene. */
    visible: number;
  }

  /** Occlusion grade and the evidence that supports its scope. */
  export type IOcclusion =
    | IAutoMovieCameraInspectionUngradedOcclusion
    | IAutoMovieCameraInspectionWitnessedOcclusion
    | IAutoMovieCameraInspectionMeasuredOcclusion;

  /** Independent framing and occlusion grades. */
  export interface IResult {
    /**
     * Complete exclusion, a crossed side of the frame, possible overlap inside
     * it, or unavailable bounds.
     */
    framing: Framing;

    /** Evidence of coverage only under the stated method. */
    occlusion: IOcclusion;
  }
}

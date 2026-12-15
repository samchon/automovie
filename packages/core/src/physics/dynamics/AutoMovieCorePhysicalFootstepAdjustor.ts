// Ported from IHMC Open Robotics Software, tag 201903_Stable (Apache-2.0):
// ihmc-common-walking-control-modules/src/main/java/us/ihmc/
// commonWalkingControlModules/captureRegion/FootstepAdjustor.java,
// adjustFootstep l.68-110, projectFootstepInCaptureRegion l.120-147 and
// calculateTouchdownFootPolygon l.156-166.
import { PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE } from "../../internal/physical-push-recovery/PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE";
import { PHYSICAL_FOOTSTEP_ADJUSTOR_SHRINK_TOUCHDOWN_POLYGON_FACTOR } from "../../internal/physical-push-recovery/PHYSICAL_FOOTSTEP_ADJUSTOR_SHRINK_TOUCHDOWN_POLYGON_FACTOR";
import { preparePhysicalFootstepAdjustorAdjust } from "../../internal/physical-push-recovery/preparePhysicalFootstepAdjustorAdjust";
import type {
  AutoMovieCorePhysicalPlanarPolygon,
} from "../collision/AutoMovieCorePhysicalPlanarPolygon";

/**
 * IHMC's footstep adjustment into a capture region.
 *
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/captureRegion/FootstepAdjustor.java
 */
export namespace AutoMovieCorePhysicalFootstepAdjustor {
  /**
   * Prepare a planned footstep's move into a capture region.
   *
   * The touchdown outline, shrunk to half about the footstep, must meet the
   * region; otherwise the footstep moves to the region boundary point nearest
   * a point ten metres beyond its centroid, away from the support foot, so it
   * lands as far out as it can. All points share one floor frame.
   *
   * @param prepared The support foot's centroid and the capture region,
   *   clockwise.
   * @returns From the footstep's position and the swing foot's contact outline
   *   placed at it, the footstep's position, moved or not, and whether it
   *   moved; an empty region moves nothing.
   */
  export function prepareAdjust(
    prepared: IPrepareInput,
  ): (input: IInput) => IResult {
    return preparePhysicalFootstepAdjustorAdjust(prepared);
  }

  /** The support and region footsteps are adjusted against. */
  export interface IPrepareInput {
    /** The support foot's centroid. */
    support: AutoMovieCorePhysicalPlanarPolygon.IPoint;

    /** The capture region, clockwise; empty when there is none. */
    region: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[];
  }

  /** A planned footstep. */
  export interface IInput {
    /** The planned footstep's position. */
    position: AutoMovieCorePhysicalPlanarPolygon.IPoint;

    /** The swing foot's contact outline placed at the footstep. */
    outline: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[];
  }

  /** The footstep after the adjustment. */
  export interface IResult {
    /** Its position. */
    position: AutoMovieCorePhysicalPlanarPolygon.IPoint;

    /** Whether it moved. */
    adjusted: boolean;
  }

  /** The touchdown outline's scale about the footstep (l.33). */
  export const SHRINK_TOUCHDOWN_POLYGON_FACTOR: number = PHYSICAL_FOOTSTEP_ADJUSTOR_SHRINK_TOUCHDOWN_POLYGON_FACTOR;

  /** How far beyond the region's centroid the projected point lies (l.137). */
  export const PROJECTION_DISTANCE: number = PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE;
}

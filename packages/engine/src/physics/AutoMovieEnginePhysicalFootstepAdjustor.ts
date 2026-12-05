// Ported from IHMC Open Robotics Software, tag 201903_Stable (Apache-2.0):
// ihmc-common-walking-control-modules/src/main/java/us/ihmc/
// commonWalkingControlModules/captureRegion/FootstepAdjustor.java,
// adjustFootstep l.68-110, projectFootstepInCaptureRegion l.120-147 and
// calculateTouchdownFootPolygon l.156-166.
import {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";

/**
 * IHMC's footstep adjustment into a capture region.
 *
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/captureRegion/FootstepAdjustor.java
 */
export namespace AutoMovieEnginePhysicalFootstepAdjustor {
  /**
   * Prepare a planned footstep's move into a capture region.
   *
   * The touchdown outline, shrunk to half about the footstep, must meet the
   * region; otherwise the footstep moves to the region boundary point nearest
   * a point ten metres beyond its centroid, away from the support foot, so it
   * lands as far out as it can. All points share one floor frame.
   *
   * @param prepared The support foot's centroid and the clockwise region.
   * @returns The reader of the footstep and its placed outline, giving the
   *   footstep and whether it moved; an empty region moves nothing.
   */
  export function prepareAdjust(
    prepared: IPrepareInput,
  ): (input: IInput) => IResult {
    const { support, region }: IPrepareInput = prepared;
    if (region.length === 0)
      return (input: IInput): IResult => ({
        position: { ...input.position },
        adjusted: false,
      });

    // The region's boundary beyond its centroid, away from the support
    // (l.120-147).
    const centroid: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalPlanarPolygon.centroid(
      region,
    );
    const dx: number = centroid.x - support.x;
    const dy: number = centroid.y - support.y;
    const length: number = Math.hypot(dx, dy);
    const far: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
      x:
        centroid.x +
        (dx / length) *
          AutoMovieEnginePhysicalFootstepAdjustor.PROJECTION_DISTANCE,
      y:
        centroid.y +
        (dy / length) *
          AutoMovieEnginePhysicalFootstepAdjustor.PROJECTION_DISTANCE,
    };
    const moved: AutoMovieEnginePhysicalPlanarPolygon.IPoint =
      AutoMovieEnginePhysicalPlanarPolygon.prepareProject(region)(far);
    return (input: IInput): IResult => {
      // The touchdown outline shrunk to half about the footstep (l.156-166)
      // meets the region: the footstep stays (l.89-100).
      const touchdown: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = AutoMovieEnginePhysicalPlanarPolygon.hull(
        AutoMovieEnginePhysicalPlanarPolygon.scale(
          input.outline,
          input.position,
          AutoMovieEnginePhysicalFootstepAdjustor.SHRINK_TOUCHDOWN_POLYGON_FACTOR,
        ),
      );
      return AutoMovieEnginePhysicalPlanarPolygon.intersect(region, touchdown)
        .length > 0
        ? { position: { ...input.position }, adjusted: false }
        : { position: { ...moved }, adjusted: true };
    };
  }

  /** The support and region footsteps are adjusted against. */
  export interface IPrepareInput {
    /** The support foot's centroid. */
    support: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The capture region, clockwise; empty when there is none. */
    region: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];
  }

  /** A planned footstep. */
  export interface IInput {
    /** The planned footstep's position. */
    position: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The swing foot's contact outline placed at the footstep. */
    outline: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];
  }

  /** The footstep after the adjustment. */
  export interface IResult {
    /** Its position. */
    position: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** Whether it moved. */
    adjusted: boolean;
  }

  /** The touchdown outline's scale about the footstep (l.33). */
  export const SHRINK_TOUCHDOWN_POLYGON_FACTOR: number = 0.5;

  /** How far beyond the region's centroid the projected point lies (l.137). */
  export const PROJECTION_DISTANCE: number = 10.0;
}

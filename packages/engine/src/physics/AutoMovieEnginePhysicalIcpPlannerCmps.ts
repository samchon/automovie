import { centroidPhysicalIcpPlannerCmps } from "../internal/icp-planner/centroidPhysicalIcpPlannerCmps";
import { entryPhysicalIcpPlannerCmps } from "../internal/icp-planner/entryPhysicalIcpPlannerCmps";
import { preparePhysicalIcpPlannerCmpsBetween } from "../internal/icp-planner/preparePhysicalIcpPlannerCmpsBetween";
import { preparePhysicalIcpPlannerCmpsExit } from "../internal/icp-planner/preparePhysicalIcpPlannerCmpsExit";
import { preparePhysicalIcpPlannerCmpsStep } from "../internal/icp-planner/preparePhysicalIcpPlannerCmpsStep";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "./AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "./AutoMovieEnginePhysicalPlanarPolygon";

/**
 * IHMC 201903's reference pivots, two per support: entry, exit and final.
 *
 * A foot is its sole frame and its support vertices in that frame, X forward
 * and Y left, metres (l.522-544). Pivots are world floor points.
 *
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/ReferenceCentroidalMomentumPivotLocationsCalculator.java
 */
export namespace AutoMovieEnginePhysicalIcpPlannerCmps {
  /** A foot on the floor. */
  export interface IFoot {
    /** Which foot, for the sign of the inside offsets. */
    side: "left" | "right";

    /** The sole frame on the floor. */
    frame: AutoMovieEnginePhysicalPlanarPolygon.IFrame;

    /** The support polygon's vertices in the sole frame, any order, metres. */
    polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[];
  }

  /** The pivot parameters. */
  export interface IParameters {
    /** The entry pivot's forward and inside offset from the centroid, m. */
    entryOffset: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The exit pivot's offset, forward and inside, metres. */
    exitOffset: AutoMovieEnginePhysicalPlanarPolygon.IPoint;

    /** The entry pivot's forward offset bounds, metres. */
    entryBounds: IBounds;

    /** The exit pivot's forward offset bounds, metres. */
    exitBounds: IBounds;

    /** The share of the step length added to the forward offset. */
    stepLengthFactor: number;

    /** How far inside the foot's edges a pivot stays, metres. */
    safeDistance: number;

    /**
     * Where the final pivot sits from the first foot's centroid to the next.
     *
     * 0.5 is the feet's joint centroid.
     */
    chicken: number;
  }

  /** A closed interval. */
  export interface IBounds {
    /** The least value. */
    min: number;

    /** The greatest value. */
    max: number;
  }

  /**
   * The support foot's entry pivot with no previous foot (l.546-610).
   *
   * The centroid moves forward by the step-length share plus the entry offset,
   * clamped to the entry bounds, then inside, onto the foot shrunk by the safe
   * distance.
   *
   * @param foot The support foot.
   * @param parameters The parameters.
   * @returns The entry pivot.
   */
  export function entry(foot: IFoot, parameters: IParameters): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return entryPhysicalIcpPlannerCmps(foot, parameters);
  }

  /**
   * Prepare the support foot's exit pivot toward the last foot (l.612-718).
   *
   * An arealess foot's only vertex; else the centroid moved toward the next
   * by the step-length share plus the exit offset, clamped, then inside, onto
   * the shrunk foot. Toe placements need a later step, so never apply.
   *
   * @param foot The support foot.
   * @param parameters The parameters.
   * @returns The reader of the exit pivot toward the upcoming foot's centroid.
   * @returns The reader of the exit pivot toward the upcoming foot's centroid on
   *   the floor.
   */
  export function prepareExit(
    foot: IFoot,
    parameters: IParameters,
  ): (
    upcoming: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return preparePhysicalIcpPlannerCmpsExit(foot, parameters);
  }

  /** Share the sole geometry of a single-support step's two pivots. */
  export function prepareStep(foot: IFoot, parameters: IParameters): IPreparedStep {
    return preparePhysicalIcpPlannerCmpsStep(foot, parameters);
  }

  /** Prepared entry pivot and the exit pivot toward a particular landing. */
  export interface IPreparedStep {
    /** The entry pivot on the floor. */
    entry: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The exit pivot toward the upcoming landing. */
    exit(upcoming: AutoMovieEnginePhysicalIcpPlannerTools.IFloor):
      AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /**
   * A foot's support centroid on the floor (l.505-511).
   *
   * @param foot The foot.
   * @returns Its centroid.
   */
  export function centroid(foot: IFoot): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return centroidPhysicalIcpPlannerCmps(foot);
  }

  /**
   * Prepare the final pivot between two feet (l.766-797).
   *
   * The chicken fraction, clamped to `[0, 1]`, moves it from the first foot's
   * centroid to the joint hull's by 0.5, then on to the second's.
   *
   * @param first The first foot.
   * @param parameters The parameters.
   * @returns The reader of the final pivot between it and the second foot.
   */
  export function prepareBetween(
    first: IFoot,
    parameters: IParameters,
  ): (second: IFoot) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return preparePhysicalIcpPlannerCmpsBetween(first, parameters);
  }
}

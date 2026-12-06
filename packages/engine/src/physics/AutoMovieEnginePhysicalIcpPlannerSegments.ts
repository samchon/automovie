import { initializePhysicalIcpPlannerSegments } from "../internal/icp-planner/initializePhysicalIcpPlannerSegments";
import { PHYSICAL_ICP_PLANNER_SEGMENTS_MINIMUM_SPLINE_DURATION } from "../internal/icp-planner/PHYSICAL_ICP_PLANNER_SEGMENTS_MINIMUM_SPLINE_DURATION";
import { preparePhysicalIcpPlannerSegmentsCompute } from "../internal/icp-planner/preparePhysicalIcpPlannerSegmentsCompute";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "./AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "./AutoMovieEnginePhysicalPlanarPolygon";

/**
 * IHMC 201903's two-pivot single-support capture-point trajectory.
 *
 * The point diverges from the entry pivot, a cubic carries it across the
 * switch, then it diverges from the exit pivot. Each boundary point is held in
 * the sole's frame and the world, blended from sole to world through single
 * support (l.54-80, l.338-446), so a slipping sole stretches the plan.
 * Points are world floor points, metres; times seconds.
 *
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/ICPPlannerSegmentedTrajectoryGenerator.java
 */
export namespace AutoMovieEnginePhysicalIcpPlannerSegments {
  /** The trajectory's boundary points in one frame's coordinates. */
  export interface ICopies<Point, State> {
    /** The capture point at the start of single support. */
    initialIcp: Point;

    /** The entry pivot. */
    initialCmp: Point;

    /** The exit pivot. */
    finalCmp: Point;

    /** The cubic's start state. */
    start: State;

    /** The cubic's end state. */
    end: State;
  }

  /** The initialized trajectory. */
  export interface ISegments {
    /** The pendulum's rate, per second. */
    omega: number;

    /** The single support's duration, seconds. */
    total: number;

    /** When the cubic starts, seconds into single support. */
    startOfSpline: number;

    /** When it ends. */
    endOfSpline: number;

    /** The boundary points in the support sole's coordinates. */
    sole: ICopies<AutoMovieEnginePhysicalPlanarPolygon.IPoint, AutoMovieEnginePhysicalIcpPlannerTools.IAttached>;

    /** The boundary points on the floor. */
    world: ICopies<AutoMovieEnginePhysicalIcpPlannerTools.IFloor, AutoMovieEnginePhysicalIcpPlannerTools.IState>;
  }

  /** The shortest cubic with an exit-pivot minimum time, seconds (l.111). */
  export const MINIMUM_SPLINE_DURATION: number = PHYSICAL_ICP_PLANNER_SEGMENTS_MINIMUM_SPLINE_DURATION;

  /**
   * Initialize the trajectory (l.214-289).
   *
   * The cubic spans half the maximum spline duration each way of the switch,
   * within single support, ending the exit minimum time early if set. Its
   * ends diverge from the initial capture point and the exit corner point;
   * each is also held in the sole's coordinates.
   *
   * @param input The rate, pivot times, spline limits, boundary points,
   *   pivots, and the sole's frame as the plan is made.
   * @param input The pendulum's rate; the times on the entry and exit pivots,
   *   seconds; the maximum spline duration and the minimum time on the exit
   *   pivot, seconds; the initial capture point, the exit corner point, and the
   *   entry and exit pivots; and the support sole's frame as the plan is made.
   * @returns The trajectory.
   */
  export function initialize(input: IInitializeInput): ISegments {
    return initializePhysicalIcpPlannerSegments(input);
  }

  /**
   * Prepare the capture point's reader through single support (l.305-395).
   *
   * Time clamps to single support: entry divergence, the cubic, then exit
   * divergence. Sole copies follow the present sole and blend by progression
   * (l.404-418); divergence commutes with the sole's rigid motion.
   *
   * @param segments The trajectory.
   * @returns The reader of the capture point and its rate `t` seconds into
   *   single support, from the support sole's frame then.
   * @returns The reader of the capture point and its rate at a time `t` into
   *   single support, seconds, from the support sole's frame then.
   */
  export function prepareCompute(
    segments: ISegments,
  ): (
    t: number,
    sole: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
    return preparePhysicalIcpPlannerSegmentsCompute(segments);
  }

  /** The `input` argument of `initialize`. */
  export interface IInitializeInput {
    /** The pendulum's natural frequency, per second. */
    omega: number;

    /** The time on the entry pivot, seconds. */
    onInitial: number;

    /** The time on the exit pivot, seconds. */
    onFinal: number;

    /** The longest cubic across the pivot switch, seconds. */
    maximumSplineDuration: number;

    /** The least time left on the exit pivot after the cubic, seconds. */
    minimumTimeOnFinal: number;

    /** The initial capture point. */
    initialIcp: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The exit corner point. */
    finalCorner: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The entry pivot. */
    initialCmp: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The exit pivot. */
    finalCmp: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The support sole's frame as the plan is made. */
    sole: AutoMovieEnginePhysicalPlanarPolygon.IFrame;
  }
}

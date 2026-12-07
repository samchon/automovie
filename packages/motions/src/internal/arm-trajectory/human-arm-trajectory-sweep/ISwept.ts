import type {
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One probe's sweep against one shape over one frame step.
 */
export interface ISwept {
  /**
   * The probe, by index among the placed arm's probes: one of its collider
   * probes (from `HUMAN_ARM_SURFACE_PROBE`).
   */
  probe: number;

  /**
   * The shape, by index in the frame of the interval's first waypoint.
   */
  shape: number;

  /**
   * The step's first waypoint.
   */
  from: number;

  /**
   * The probe's place there, carried into the shape's frame at the interval's
   * first waypoint (`prepareHumanArmSweepHalfStepCarry`), world metres.
   */
  start: IAutoMovieVector3;

  /**
   * The turn that carries a direction from that waypoint's frame of the shape
   * to the interval's first.
   */
  first: IAutoMovieQuaternion;

  /**
   * The step's last waypoint.
   */
  other: number;

  /**
   * The probe's place there, carried the same way, world metres.
   */
  to: IAutoMovieVector3;

  /**
   * The turn that carries a direction from that waypoint's frame the same
   * way.
   */
  turn: IAutoMovieQuaternion;

  /**
   * The step's signed distance to the shape less the probe's radius, metres
   * (negative inside): the chord's, as TrajOpt reads the step between two
   * poses (Schulman et al. 2014, section IV-B).
   */
  clear: number;

  /**
   * The least distance the probe may keep to the shape over the step,
   * metres: the lesser of its allowances at the step's two waypoints.
   */
  lower: number;

  /**
   * The shape's reading against the step's chord (`physicalShapeNearest`), in
   * the shape's frame at the interval's first waypoint: the convex model
   * takes the step's gradient from it, reading the shape no more.
   */
  near: IAutoMoviePhysicalShapeNearest.IResult;
}

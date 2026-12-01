import type { IAutoMovieVector3 } from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";

/**
 * How a chain's tip moves per degree of each joint, in closed form, for any
 * rig.
 *
 * Use it in a fit whose goal is a point or a direction, such as a fingertip on
 * a key. A coupled joint, such as a distal phalanx, adds to its driver's
 * column. To run the fit itself on a digit use
 * `AutoMovieEngineKinematics.fitDigitToTarget`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineJacobian {
  /** One joint angle a goal depends on. */
  export interface IVariable {
    /** The joint's world axis at the current pose, unit. */
    axis: IAutoMovieVector3;

    /** The joint's world origin, metres. */
    origin: IAutoMovieVector3;
  }

  /** A coupled variable's share of a driving one, such as a distal phalanx. */
  export interface ICoupling {
    /** The driven variable's index. */
    driven: number;

    /** The driving variable's index. */
    driver: number;

    /** Degrees the driven turns per degree of the driver. */
    ratio: number;
  }

  /** The variables a goal's columns are built over. */
  export interface IProps {
    /** The variables, root to tip. */
    variables: readonly IVariable[];

    /** Couplings folded into their drivers' columns; none when absent. */
    couplings?: readonly ICoupling[];
  }

  /**
   * Reads how far a point on the tip moves per degree of each joint, metres.
   *
   * Each column is the joint's axis crossed with the point's offset from the
   * joint, times radians per degree. No refusal.
   *
   * Follows pinocchio b4a2283, `include/pinocchio/algorithm/frames.hpp`,
   * `getFrameJacobian`, BSD-2.
   *
   * @param props The variables and couplings.
   * @param point The point, world metres.
   * @returns One column per variable, zero for a driven one.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function point(
    props: IProps,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3[] {
    return pendingKernel("AutoMovieEngineJacobian.point", [props, point]);
  }

  /**
   * Reads how a direction carried by the tip turns per degree of each joint.
   *
   * Each column is the joint's axis crossed with the direction, times radians
   * per degree. No refusal.
   *
   * Follows pinocchio b4a2283, `include/pinocchio/algorithm/frames.hpp`, BSD-2.
   *
   * @param props The variables and couplings.
   * @param direction The unit direction, world.
   * @returns One column per variable, zero for a driven one.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function direction(
    props: IProps,
    direction: IAutoMovieVector3,
  ): IAutoMovieVector3[] {
    return pendingKernel("AutoMovieEngineJacobian.direction", [
      props,
      direction,
    ]);
  }
}

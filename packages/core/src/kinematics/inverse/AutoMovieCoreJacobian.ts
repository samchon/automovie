import {
  type IAutoMovieVector3,
} from "@automovie/interface";

import type { IJacobianCoupling } from "../../internal/kinematics/jacobian/IJacobianCoupling";
import type { IJacobianProps } from "../../internal/kinematics/jacobian/IJacobianProps";
import type { IJacobianVariable } from "../../internal/kinematics/jacobian/IJacobianVariable";
import { measureManipulability as measureJacobianManipulability } from "../../internal/kinematics/jacobian/measureManipulability";
import { prepareDirectionJacobian } from "../../internal/kinematics/jacobian/prepareDirectionJacobian";
import { preparePointJacobian } from "../../internal/kinematics/jacobian/preparePointJacobian";

/** World-space derivatives of points and directions carried by revolute joints. */
export namespace AutoMovieCoreJacobian {
  /** One revolute coordinate affecting the goal. */
  export type IVariable = IJacobianVariable;

  /** One joint driven directly by an independent coordinate. */
  export type ICoupling = IJacobianCoupling;

  /** Fixed joint couplings for a column reader. */
  export type IProps = IJacobianProps;

  /**
   * Prepare a world point's derivative in metres per degree.
   *
   * Read the current axes, origins and world point. The result has one
   * column per input joint, with driven contributions added to their
   * drivers and zeros at the driven indices.
   */
  export function preparePoint(
    props: IProps,
  ): (
    variables: readonly IVariable[],
    point: IAutoMovieVector3,
  ) => IAutoMovieVector3[] {
    return preparePointJacobian(props);
  }

  /**
   * Prepare a world direction's derivative per degree.
   *
   * Read the current axes and world unit direction. The result uses the
   * same column order and coupling rule as {@link preparePoint}.
   */
  export function prepareDirection(
    props: IProps,
  ): (
    variables: readonly IVariable[],
    direction: IAutoMovieVector3,
  ) => IAutoMovieVector3[] {
    return prepareDirectionJacobian(props);
  }

  /**
   * Measure how freely a chain moves and turns its tip from a posture.
   *
   * Return the product of the singular values of the tip's Jacobian, zero where
   * the chain is singular. Compare only chains with equally many joints.
   *
   * @param variables The chain's joints, from its root to its tip.
   * @param tip The world point the chain moves, in metres.
   */
  export function measureManipulability(
    variables: readonly IVariable[],
    tip: IAutoMovieVector3,
  ): number {
    return measureJacobianManipulability(variables, tip);
  }
}

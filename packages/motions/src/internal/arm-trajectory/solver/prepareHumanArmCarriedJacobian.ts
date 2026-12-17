import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";
import {
  prepareHumanArmJacobianPointMotion as preparePointMotion,
} from "../kinematics/prepareHumanArmJacobianPointMotion";
import type {
  IHumanArmTrajectoryJacobiansJacobian,
} from "./IHumanArmTrajectoryJacobiansJacobian";

/**
 * The motion of a point riding one of an arm's segments, per coordinate: the
 * segment's origin's motion plus its turn about it.
 * Parameter placed: The arm placed at the waypoint.
 * Parameter jac: Its Jacobians there.
 * Returns: The reader of its motion, millimetres per coordinate unit, a column
 * per free coordinate, at the segment the point rides and the point, world
 * metres.
 */
export function prepareHumanArmCarriedJacobian(
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  jac: IHumanArmTrajectoryJacobiansJacobian,
): (owner: HumanArmSegment, p: IAutoMovieVector3) => IAutoMovieVector3[] {
  return (
    owner: HumanArmSegment,
    p: IAutoMovieVector3,
  ): IAutoMovieVector3[] => {
    const origin: IAutoMovieVector3 =
      owner === "upper"
        ? placed.shoulder
        : owner === "lower"
          ? placed.elbow
          : placed.wrist;
    const moved: ReturnType<typeof preparePointMotion> = preparePointMotion(
      AutoMovieCoreVector3.subtract(p, origin),
    );
    return jac.segments.map(
      (
        column: IHumanArmTrajectoryJacobiansJacobian["segments"][number],
      ): IAutoMovieVector3 =>
        moved(
          owner === "upper"
            ? column.upper
            : owner === "lower"
              ? column.lower
              : column.hand,
        ),
    );
  };
}

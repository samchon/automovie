import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import type {
  IHumanArmTrajectoryJacobiansJacobian,
} from "./IHumanArmTrajectoryJacobiansJacobian";
import {
  prepareHumanArmWaypointJacobian,
} from "./prepareHumanArmWaypointJacobian";

/**
 * The Jacobians of every probe, the contact and the hand's rotation of every
 * arm at every inner waypoint; an outer waypoint's are empty. Probe columns
 * are assembled only when a row asks for them.
 * Parameter c: The context.
 * Returns: The reader, at each arm's coordinates at each waypoint and the
 * iterate's evaluation, of its Jacobians per arm and waypoint.
 */
export function prepareHumanArmTrajectoryJacobians(
  c: IHumanArmTrajectoryModelContext,
): (
  x: readonly (readonly number[])[][],
  at: IHumanArmTrajectoryModelEvaluation,
) => IHumanArmTrajectoryJacobiansJacobian[][] {
  const waypoints: readonly (readonly WaypointJacobian[])[] = c.frames.map(
    (
      frames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[],
      a: number,
    ): WaypointJacobian[] => {
      const waypoint: ReturnType<typeof prepareHumanArmWaypointJacobian> =
        prepareHumanArmWaypointJacobian(c, a);
      return frames.map(
        (
          _: IAutoMovieMotionHumanArmGeometry.IFrame,
          k: number,
        ): WaypointJacobian => waypoint(k),
      );
    },
  );
  return (
    x: readonly (readonly number[])[][],
    at: IHumanArmTrajectoryModelEvaluation,
  ): IHumanArmTrajectoryJacobiansJacobian[][] =>
    waypoints.map(
      (
        arm: readonly WaypointJacobian[],
      ): IHumanArmTrajectoryJacobiansJacobian[] =>
        arm.map(
          (read: WaypointJacobian): IHumanArmTrajectoryJacobiansJacobian =>
            read(x, at),
        ),
    );
}

/**
 * The Jacobians of one arm at one waypoint.
 */
type WaypointJacobian = ReturnType<
  ReturnType<typeof prepareHumanArmWaypointJacobian>
>;

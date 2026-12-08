import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanForceDirected,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";

/**
 * Locate the impulse quadrant in the body's heading.
 *
 * Modeled on Godot `Basis::xform_inv` in `core/math/basis.h`
 * at `7c97c297793ce4711679491d34693a5719a79ebe`.
 */
export function readHumanForceDirection(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanForce.IDirectionProps,
):
  | IAutoMovieMotionHumanForceDirected
  | IAutoMovieMotionHumanMeasureFailure {
  const { impulse } = props;
  const size: number = Math.hypot(impulse.x, impulse.z);
  if (size === 0)
    return {
      success: false,
      kind: "parameter",
      axis: "impulse",
      value: impulse,
      feasible: null,
      reason: "a vertical or zero impulse has no heading on the floor",
      fix: "give the impulse a horizontal component",
    };
  const posture: IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context)(props.time ?? 0);
  const yaw: number = (posture.yaw * Math.PI) / 180;
  const left: number = impulse.x * Math.cos(yaw) - impulse.z * Math.sin(yaw);
  const ahead: number = impulse.x * Math.sin(yaw) + impulse.z * Math.cos(yaw);
  const degrees: number = (Math.atan2(left, ahead) * 180) / Math.PI;
  const angle: number = degrees === -180 ? 180 : degrees;
  const toward: IAutoMovieMotionHumanForceDirected["toward"] =
    Math.abs(angle) <= 45
      ? "front"
      : Math.abs(angle) >= 135
        ? "back"
        : angle > 0
          ? "left"
          : "right";
  return { success: true, toward, angle, size };
}

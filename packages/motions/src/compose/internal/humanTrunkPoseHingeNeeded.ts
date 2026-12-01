import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTrunkPoseWrist } from "./IHumanTrunkPoseWrist";
import type { IHumanTrunkPoseAxis } from "./IHumanTrunkPoseAxis";
import { prepareHumanTrunkPoseAxis } from "./humanTrunkPoseAxis";
import { prepareHumanTrunkPoseShoulder } from "./humanTrunkPoseShoulder";

/*
 * The least forward hinge about the hip joints' axis that brings one wrist
 * within its reach of its shoulder on a posture, in the closed form `least`
 * describes, with no bound from the hips' range.
 * Parameter body: The body.
 * Returns: The reader of the degrees, at least 0, from the posture hinged and
 * the wrist, its arm and, optionally, the reach it may use; `Infinity` when no
 * turn about the axis brings the wrist within reach.
 */
export function prepareHumanTrunkPoseHingeNeeded(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  wrist: IHumanTrunkPoseWrist,
) => number {
  const axisOf: (posture: IAutoMovieMotionHumanPosture) => IHumanTrunkPoseAxis =
    prepareHumanTrunkPoseAxis(body);
  const length: number = body.measure.upperArm + body.measure.forearm;
  const left: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
    prepareHumanTrunkPoseShoulder(body, "left");
  const right: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
    prepareHumanTrunkPoseShoulder(body, "right");
  return (
    posture: IAutoMovieMotionHumanPosture,
    wrist: IHumanTrunkPoseWrist,
  ): number => {
    const hip: IHumanTrunkPoseAxis = axisOf(posture);
    const arm: number = wrist.reach ?? length;
    const s: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      wrist.from ?? (wrist.side === "left" ? left : right)(posture),
      hip.point,
    );
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      hip.axis,
      AutoMovieEngineVector3.dot(s, hip.axis),
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(s, along);
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      wrist.point,
      hip.point,
    );
    const a: number = AutoMovieEngineVector3.dot(d, across);
    const b: number = AutoMovieEngineVector3.dot(
      d,
      AutoMovieEngineVector3.cross(hip.axis, across),
    );
    const k: number =
      (AutoMovieEngineVector3.dot(s, s) +
        AutoMovieEngineVector3.dot(d, d) -
        arm * arm) /
        2 -
      AutoMovieEngineVector3.dot(d, along);
    const r: number = Math.hypot(a, b);
    // Every turn reaches, or none does.
    if (k <= -r) return 0;
    if (k > r) return Infinity;
    // The wrist is reached on [centre - half, centre + half], once a turn.
    const centre: number = Math.atan2(b, a);
    const half: number = Math.acos(k / r);
    const low: number = centre - half;
    const high: number = centre + half;
    if (low <= 0 && high >= 0) return 0;
    return ((low > 0 ? low : low + 2 * Math.PI) * 180) / Math.PI;
  };
}

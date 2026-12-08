import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { SIDES } from "../reference-frames/SIDES";
import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";

/**
 * Intersect each two-link knee circle with its foot's sagittal plane.
 */
export function prepareKneePlanes(
  body: IAutoMovieMotionHumanBody,
): (original: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const leg: number = body.measure.shank,
    thigh: number = body.measure.thigh;
  const hipsAt: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  return (
    original: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const hips = hipsAt(
      original.root,
      humanPostureHeading(original),
      original.joints.hips,
    );
    const limbs = { ...original.limbs };
    for (const side of SIDES) {
      const goal = limbs[`${side}Leg`]!;
      const frame = { origin: goal.point, yaw: original.yaw };
      const hip = prepareHumanFrameLocal(frame)(hips[side]),
        length = Math.hypot(hip.y, hip.z);
      if (length === 0) continue;
      const along =
        (leg * leg - thigh * thigh + hip.x * hip.x + length * length) /
        (2 * length);
      const across = Math.sqrt(Math.max(0, leg * leg - along * along));
      const knee = prepareHumanFramePoint(frame)({
        x: 0,
        y: (along * hip.y - across * hip.z) / length,
        z: (along * hip.z + across * hip.y) / length,
      });
      limbs[`${side}Leg`] = { ...goal, bend: knee };
    }
    return { ...original, limbs };
  };
}

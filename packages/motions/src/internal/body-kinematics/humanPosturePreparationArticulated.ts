import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import type { IHumanPosturePreparationPlaced } from "../jump/IHumanPosturePreparationPlaced";

/**
 * A placed posture as the articulation its solve reached: the placed root,
 * heading and turn, every bone at the solve's clinical angles and no goal, so
 * a reader evaluates it by forward kinematics alone instead of solving the
 * placed goals again. A neutral (null) coordinate reads as zero.
 * Parameter placed: The placed posture and its solve.
 * Returns: A fresh joints-only posture.
 */
export function humanPosturePreparationArticulated(placed: IHumanPosturePreparationPlaced): IAutoMovieMotionHumanPosture {
  const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    placed.solved;
  const joints: IAutoMovieMotionHumanPosture["joints"] = Object.fromEntries(
    solved.pose.joints.map((joint) => [
      joint.bone,
      [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
    ]),
  );
  const posture: IAutoMovieMotionHumanPosture = placed.posture;
  return {
    root: { ...posture.root },
    yaw: posture.yaw,
    pitch: posture.pitch,
    roll: posture.roll,
    joints,
    limbs: {},
    ...(posture.rotation === undefined ? {} : { rotation: posture.rotation }),
  };
}

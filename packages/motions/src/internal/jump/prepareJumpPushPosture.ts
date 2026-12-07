import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { prepareLowerHumanPosture } from "../body-kinematics/prepareLowerHumanPosture";
import type { IJumpPushPhase } from "./IJumpPushPhase";
import type { IJumpPushProps } from "./IJumpPushProps";
import type { IJumpPushPush } from "./IJumpPushPush";
import { jumpPushBent } from "./jumpPushBent";
import { prepareJumpJoints } from "./prepareJumpJoints";

/**
 * The lowered raw push posture from the same paths used at release.
 * Parameter props: The completed push inputs and its own root curve.
 * Parameter paths: The prepared push paths.
 * Returns: The reader of the raw posture after the ordinary planted-leg
 * lowering, at the push's own time, held at its endpoints.
 */
export function prepareJumpPushPosture(
  props: IJumpPushProps,
  paths: IJumpPushPush,
): (t: number) => IAutoMovieMotionHumanPosture {
  const table: ReturnType<typeof prepareJumpJoints> = prepareJumpJoints(
    props.body,
    props.upright.joints,
  );
  const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(props.body)();
  return (t: number): IAutoMovieMotionHumanPosture => {
    const phase: IJumpPushPhase = paths.sample(
      Math.min(props.push, Math.max(0, t)),
    );
    const joints: IAutoMovieMotionHumanPosture["joints"] = table(
      paths.left.arm(phase),
      paths.right.arm(phase),
    );
    const written: Pick<IAutoMovieMotionHumanPosture, "joints" | "limbs"> =
      paths.write(phase);
    return lower({
      root: phase.root,
      yaw: phase.yaw,
      pitch: 0,
      roll: 0,
      joints: {
        ...joints,
        // The entered elbow's gap from the rule fades with the push.
        leftLowerArm: jumpPushBent(joints.leftLowerArm!, paths.left.elbow(phase)),
        rightLowerArm: jumpPushBent(joints.rightLowerArm!, paths.right.elbow(phase)),
        ...written.joints,
      },
      limbs: written.limbs,
    });
  };
}

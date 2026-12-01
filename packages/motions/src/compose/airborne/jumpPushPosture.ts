import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { jumpJoints } from "./jumpJoints";
import { prepareJumpJoints } from "./jumpJoints";
import { prepareLowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import type { IJumpPushProps } from "./jumpPush";
import type { IJumpPushPush } from "./jumpPush";
import type { IJumpPushPhase } from "./jumpPush";

/*
 * The lowered raw push posture from the same paths used at release.
 * Parameter props: The completed push inputs and its own root curve.
 * Parameter paths: The prepared push paths.
 * Parameter seconds: Local phase seconds, held at its endpoints.
 * Parameter resolution: Optional exact FK reader or lazy supplier borrowed only for
 * this synchronous phase evaluation.
 * Parameter prepared: Optional fixed-body joint-prefix/lowering writers owned by
 * this same jump plan; omitted calls retain ordinary live joint-table and
 * dimension reads.
 * Returns: The raw posture after the ordinary planted-leg lowering.
 */
export function jumpPushPosture(
  props: IJumpPushProps,
  paths: IJumpPushPush,
  seconds: number,
  resolution?: IAutoMoviePoseResolution.ISource,
  prepared?: IPrepared,
): IAutoMovieMotionHumanPosture {
  const read: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(resolution);
  const t: number = Math.min(props.push, Math.max(0, seconds));
  const phase: IJumpPushPhase = paths.sample(t);
  const root: IAutoMovieVector3 = phase.root;
  const left: number = paths.arm(phase, "left");
  const right: number = paths.arm(phase, "right");
  const joints: IAutoMovieMotionHumanPosture["joints"] =
    prepared === undefined
      ? jumpJoints(props.body, props.upright.joints, left, right)
      : prepared.joints(left, right);
  // The entered elbow's gap from the rule fades with the push (`IPush.elbow`).
  for (const side of ["left", "right"] as const) {
    const gap: number = paths.elbow(phase, side);
    const lower: readonly [number, number, number] | undefined =
      joints[`${side}LowerArm`];
    if (gap !== 0 && lower !== undefined)
      joints[`${side}LowerArm`] = [lower[0] + gap, lower[1], lower[2]];
  }
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
  paths.write(phase, joints, limbs, read);
  const posture: IAutoMovieMotionHumanPosture = {
    root,
    yaw: phase.yaw,
    pitch: 0,
    roll: 0,
    joints,
    limbs,
  };
  return prepared === undefined
    ? lowerHumanPosture(props.body, posture, undefined, read)
    : prepared.lower(posture, read);
}

/*
 * Two unchanged-body prerequisites owned by the actual jump plan, never query
 * poses or borrowed workspaces.
 */
interface IPrepared {
  /*
   * Original relaxed/upright prefix and arm separation; every sample still owns
   * its table/arm tuples.
   */
  joints: ReturnType<typeof prepareJumpJoints>;
  /*
   * Original minimum-knee reach; every actual plant, hip and lowering remains
   * current.
   */
  lower: ReturnType<typeof prepareLowerHumanPosture>;
}

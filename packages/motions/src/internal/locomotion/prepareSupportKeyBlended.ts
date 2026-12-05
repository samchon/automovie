import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareBlendHumanJoint } from "../joint-interpolation/prepareBlendHumanJoint";
import { prepareBlendHumanJointBetween } from "../joint-interpolation/prepareBlendHumanJointBetween";
import type { ISupportKeyBlendPair } from "./ISupportKeyBlendPair";

/**
 * Prepare interpolation between two joint-space support keys the caller holds
 * unchanged: each joint on its own range (`blendHumanJoint`), the root
 * linearly and the heading the shorter way. Reads take the share unclipped;
 * outputs carry no limb goals.
 * Parameter body: The unchanged body and its canonical axes/ranges.
 * Parameter a: The fixed key at zero progress, in world metres and degrees.
 * Parameter b: The fixed key at full progress in the same frame.
 * Returns: A reader of the share, with a fresh posture and joint map.
 */
export function prepareSupportKeyBlended(
  body: IAutoMovieMotionHumanBody,
  a: IAutoMovieMotionHumanPosture,
  b: IAutoMovieMotionHumanPosture,
): (ratio: number) => IAutoMovieMotionHumanPosture {
  const blend: ReturnType<typeof prepareBlendHumanJoint> =
    prepareBlendHumanJoint(body);
  const pairs: ISupportKeyBlendPair[] = [];
  for (const [bone, from] of Object.entries(a.joints) as Joint[]) {
    const to: JointAngles | undefined = b.joints[bone];
    pairs.push({
      bone,
      read:
        from !== undefined && to !== undefined
          ? prepareBlendHumanJointBetween(body, bone)(from, to)
          : blend(bone)(from ?? [0, 0, 0], to ?? [0, 0, 0]),
    });
  }
  // The second key's own joints leave their rest.
  for (const [bone, to] of Object.entries(b.joints) as Joint[])
    if (a.joints[bone] === undefined)
      pairs.push({ bone, read: blend(bone)([0, 0, 0], to ?? [0, 0, 0]) });
  const root: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(a.root, b.root);
  const yaw: number = AutoMovieEngineMath.wrapDegrees(b.yaw - a.yaw);
  const pitch: number = b.pitch - a.pitch;
  const roll: number = b.roll - a.roll;
  return (ratio: number): IAutoMovieMotionHumanPosture => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const pair of pairs) joints[pair.bone] = pair.read(ratio);
    return {
      root: root(ratio),
      yaw: a.yaw + yaw * ratio,
      pitch: a.pitch + pitch * ratio,
      roll: a.roll + roll * ratio,
      joints,
      limbs: {},
    };
  };
}

/**
 * A joint's clinical angles, degrees.
 */
type JointAngles = readonly [number, number, number];

/**
 * A posture's joint and its angles.
 */
type Joint = [AutoMovieHumanoidBone, JointAngles | undefined];

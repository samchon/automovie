import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareBlendHumanJointBetween } from "../../joint-interpolation/prepareBlendHumanJointBetween";
import type { Context as AquaticPostureContext } from "./Context";
import { REST } from "./REST";

/**
 * Prepare a posed transition; the caller may replace its root with a support
 * trajectory.
 *
 * Each joint is blended the way it moves (`blendHumanJoint`): a shoulder or
 * a hip inside its swing-twist range, a hinge angle by angle. Blended as
 * three clinical numbers, an arm rising past 90 degrees of flexion while it
 * spreads turned the spread medial halfway: a keeper raising both arms to
 * block met its hands before its face, and a passer's throw dipped the ball
 * at mid-swing.
 *
 * @param body The performer's body, whose joints' axes and ranges the
 * blend reads.
 * @param from The posture at share 0.
 * @param to The posture at share 1.
 * @returns The posture at a share.
 */
export function blend(
  body: AquaticPostureContext["body"],
  from: IAutoMovieMotionHumanPosture,
  to: IAutoMovieMotionHumanPosture,
): (ratio: number) => IAutoMovieMotionHumanPosture {
  // Every bone either posture names: the first's, then the second's that the
  // first leaves out.
  const bones: AutoMovieHumanoidBone[] = Object.keys(
    from.joints,
  ) as AutoMovieHumanoidBone[];
  for (const bone of Object.keys(to.joints) as AutoMovieHumanoidBone[])
    if (from.joints[bone] === undefined) bones.push(bone);
  const reads: ((u: number) => readonly [number, number, number])[] =
    bones.map(
      (
        bone: AutoMovieHumanoidBone,
      ): ((u: number) => readonly [number, number, number]) =>
        prepareBlendHumanJointBetween(body, bone)(
          from.joints[bone] ?? REST,
          to.joints[bone] ?? REST,
        ),
    );
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const rootAt: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.root, to.root);
  const rotation =
    from.rotation === undefined && to.rotation === undefined
      ? undefined
      : {
          about: AutoMovieEngineVector3.prepareLerp(
            from.rotation?.about ?? from.root,
            to.rotation?.about ?? to.root,
          ),
          turn: AutoMovieEngineQuaternion.prepareSlerp(
            from.rotation?.turn ?? AutoMovieEngineQuaternion.identity(),
            to.rotation?.turn ?? AutoMovieEngineQuaternion.identity(),
          ),
        };
  return (ratio: number): IAutoMovieMotionHumanPosture => {
    const u: number = share(Math.min(1, Math.max(0, ratio)));
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    bones.forEach((bone: AutoMovieHumanoidBone, i: number): void => {
      joints[bone] = [...reads[i]!(u)];
    });
    return {
      ...to,
      root: rootAt(u),
      yaw: from.yaw + (to.yaw - from.yaw) * u,
      pitch: from.pitch + (to.pitch - from.pitch) * u,
      roll: from.roll + (to.roll - from.roll) * u,
      joints,
      rotation:
        rotation === undefined
          ? undefined
          : {
              about: rotation.about(u),
              turn: rotation.turn(u),
            },
    };
  };
}

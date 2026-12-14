import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieRecoilPush,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { prepareClampJointRom } from "../joint-rom/prepareClampJointRom";
import { readJointRomConstraint } from "../joint-rom/readJointRomConstraint";
import type { IImpactRecoilJoint } from "./IImpactRecoilJoint";
import { prepareScaledPushAxis } from "./prepareScaledPushAxis";
import { readPushAxis } from "./readPushAxis";

export function prepareImpactRecoil(
  chain: AutoMovieHumanoidBone[],
  skeleton: IAutoMovieSkeleton,
  falloff: number = 0.6,
): (push: IAutoMovieRecoilPush) => IAutoMoviePose {
  /*
   * Build the **flinch** a struck body yields under an impact: the reactive
   * `push` (a deflection driven by the impulse) propagates down a `chain` of
   * bones (from the contact bone toward the body) losing strength by `falloff`
   * each link, and **each joint only yields as far as its ROM allows**
   * (IAutoMovieJointConstraint). So what the hit _does_ to the body is
   * bounded by the same joint ranges the engine already validates against: a neck
   * can only snap so far, a spine only bend so much.
   *
   * This is the ROM-aware half of collision response: the reactive force decides
   * how hard the push is, the joint ROM decides how far the body actually goes.
   * The caller maps an IAutoMovieImpact's impulse to the `push`
   * magnitude.
   */
  if (falloff < 0 || falloff > 1)
    throw new RangeError(
      `impact recoil falloff must be within [0, 1], but was ${falloff}`,
    );

  const carriers: readonly IImpactRecoilJoint[] = chain.map(
    (bone: AutoMovieHumanoidBone, i: number): IImpactRecoilJoint => {
      const configured: IAutoMovieBone | undefined = skeleton.bones.find(
        (entry: IAutoMovieBone): boolean => entry.bone === bone,
      );
      const constraint: IAutoMovieJointConstraint | null =
        configured === undefined
          ? null
          : readJointRomConstraint(bone, configured.constraint);
      return {
        bone,
        constraint,
        clamp:
          constraint === null
            ? null
            : prepareClampJointRom(bone, constraint),
        scaled: prepareScaledPushAxis(powBinary64(falloff, i)),
      };
    },
  );
  return (push: IAutoMovieRecoilPush): IAutoMoviePose => {
    const flexion: number | null = readPushAxis(push.flexion);
    const abduction: number | null = readPushAxis(push.abduction);
    const twist: number | null = readPushAxis(push.twist);
    const joints: IAutoMovieJointPose[] = carriers.map(
      ({ bone, clamp, scaled }): IAutoMovieJointPose => {
        const recoil: IAutoMovieJointPose = {
          bone,
          flexion: scaled(flexion),
          abduction: scaled(abduction),
          twist: scaled(twist),
        };
        return clamp === null ? recoil : clamp(recoil);
      },
    );
    return { skeleton: skeleton.id, root: null, joints };
  };
}

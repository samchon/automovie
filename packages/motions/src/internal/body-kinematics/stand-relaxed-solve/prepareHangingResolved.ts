import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieJointPose,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { prepareHanging } from "./prepareHanging";
import type { IHangingResolved } from "./IHangingResolved";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import { preparePoseBones } from "../preparePoseBones";
import { DIGIT } from "./DIGIT";
import type { IJoints } from "./IJoints";

/**
 * The quiet stance with its arms hung at a shoulder abduction, resolved whole,
 * its digits put back to the stated shape, and its bones.
 */
export function prepareHangingResolved(
  body: IAutoMovieMotionHumanBody,
  hanging: ReturnType<typeof prepareHanging>,
  standing: IAutoMovieMotionHumanPosture,
): (abduction: number) => IHangingResolved {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const digits: boolean[] = [];
  for (const { bone } of body.skeleton.bones)
    digits[AutoMovieEngineBoneIndex[bone]] = DIGIT.test(bone);
  return (abduction: number): IHangingResolved => {
    const joints: IJoints = hanging(abduction);
    const resolved: IAutoMoviePose = resolve({
      ...standing,
      joints: { ...joints, ...standing.joints },
    }).pose;
    const pose: IAutoMoviePose = {
      ...resolved,
      joints: resolved.joints.map(
        (j: IAutoMovieJointPose): IAutoMovieJointPose => {
          const a: readonly [number, number, number] | undefined =
            joints[j.bone];
          return a === undefined || !digits[AutoMovieEngineBoneIndex[j.bone]]
            ? j
            : { bone: j.bone, flexion: a[0], abduction: a[1], twist: a[2] };
        },
      ),
    };
    return { pose, bones: bonesOf(pose) };
  };
}

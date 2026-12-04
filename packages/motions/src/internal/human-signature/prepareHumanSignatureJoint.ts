import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanSignatureBones } from "./prepareHumanSignatureBones";
import type { HumanSignatureJointPointReader } from "./HumanSignatureJointPointReader";
import { prepareHumanSignatureJointPoint } from "./prepareHumanSignatureJointPoint";

/**
 * A joint centre of the performer.
 *
 * @param reader The performer.
 * @param bone The bone whose joint it is.
 * @returns The reader of world metres at a film second, which throws an
 *   `Error` when the rig lacks the bone.
 */
export function prepareHumanSignatureJoint(
  reader: IAutoMovieMotionHumanSignature.IBones,
  bone: AutoMovieHumanoidBone,
): (t: number) => IAutoMovieVector3 {
  const bones: (t: number) => IAutoMovieResolvedBones = prepareHumanSignatureBones(reader);
  const placed: HumanSignatureJointPointReader = prepareHumanSignatureJointPoint(bone);
  return (t: number): IAutoMovieVector3 => placed(bones(t));
}

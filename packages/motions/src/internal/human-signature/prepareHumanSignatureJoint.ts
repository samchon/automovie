import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanSignatureJointPointReader } from "./HumanSignatureJointPointReader";
import { prepareHumanSignatureBones } from "./prepareHumanSignatureBones";
import { prepareHumanSignatureJointPoint } from "./prepareHumanSignatureJointPoint";

/** A joint centre of the performer. */
export function prepareHumanSignatureJoint(
  reader: IAutoMovieMotionHumanSignature.IBones,
  bone: AutoMovieHumanoidBone,
): (t: number) => IAutoMovieVector3 {
  const bones: (t: number) => IAutoMovieResolvedBones = prepareHumanSignatureBones(
    reader,
  );
  const placed: HumanSignatureJointPointReader = prepareHumanSignatureJointPoint(
    bone,
  );
  return (t: number): IAutoMovieVector3 => placed(bones(t));
}

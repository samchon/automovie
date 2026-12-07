import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { HumanSignatureJointPointReader } from "./HumanSignatureJointPointReader";
import { measureHumanSignatureFlexion } from "./measureHumanSignatureFlexion";
import { prepareHumanSignatureBones } from "./prepareHumanSignatureBones";
import { prepareHumanSignatureJointPoint } from "./prepareHumanSignatureJointPoint";

/**
 * The flexion at the middle of three joints of the performer.
 */
export function prepareHumanSignatureFlexion(
  reader: IAutoMovieMotionHumanSignature.IBones,
  proximal: AutoMovieHumanoidBone,
  centre: AutoMovieHumanoidBone,
  distal: AutoMovieHumanoidBone,
): (t: number) => number {
  const bones: (t: number) => IAutoMovieResolvedBones = prepareHumanSignatureBones(
    reader,
  );
  const above: HumanSignatureJointPointReader = prepareHumanSignatureJointPoint(
    proximal,
  );
  const middle: HumanSignatureJointPointReader = prepareHumanSignatureJointPoint(
    centre,
  );
  const below: HumanSignatureJointPointReader = prepareHumanSignatureJointPoint(
    distal,
  );
  return (t: number): number => {
    const posed: IAutoMovieResolvedBones = bones(t);
    return measureHumanSignatureFlexion(
      above(posed),
      middle(posed),
      below(posed),
    );
  };
}

import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanSignatureJointPointReader } from "./HumanSignatureJointPointReader";

/**
 * A joint centre on the bones of a moment.
 */
export function prepareHumanSignatureJointPoint(bone: AutoMovieHumanoidBone): HumanSignatureJointPointReader {
  const index: number = AutoMovieEngineBoneIndex[bone];
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
    const found: IAutoMovieResolvedBone | undefined = bones[index];
    if (found === undefined) throw new Error(`No ${bone}`);
    return found.worldPosition;
  };
}

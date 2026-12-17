import type {
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A joint centre on the bones of a moment, world metres.
 */
export type HumanSignatureJointPointReader = (
  bones: IAutoMovieResolvedBones,
) => IAutoMovieVector3;

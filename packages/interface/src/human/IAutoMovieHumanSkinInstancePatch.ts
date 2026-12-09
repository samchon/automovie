import type { IAutoMovieTransform } from "../geometry/IAutoMovieTransform";
import type { IAutoMovieJointPose } from "../pose/IAutoMovieJointPose";

/** Partial mutable update applied atomically to one realistic Human instance. */
export interface IAutoMovieHumanSkinInstancePatch {
  /** Optional root transform replacement; `null` resets root to identity. */
  root?: IAutoMovieTransform | null;

  /** Optional sparse joint overrides merged onto the current pose. */
  joints?: readonly IAutoMovieJointPose[];

  /** Optional expression morph weight updates keyed by target name. */
  expressionWeights?: Readonly<Record<string, number>>;

  /** Optional chest compression override, metres. */
  compression?: number;
}

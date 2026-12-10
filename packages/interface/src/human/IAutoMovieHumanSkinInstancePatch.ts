import type { IAutoMovieTransform } from "../geometry/IAutoMovieTransform";
import type { IAutoMovieHelperPose } from "../pose/IAutoMovieHelperPose";
import type { IAutoMovieJointPose } from "../pose/IAutoMovieJointPose";

/** Partial mutable update applied atomically to one realistic Human instance. */
export interface IAutoMovieHumanSkinInstancePatch {
  /** Optional root transform replacement; `null` resets root to identity. */
  root?: IAutoMovieTransform | null;

  /** Optional sparse joint overrides merged onto the current pose. */
  joints?: readonly IAutoMovieJointPose[];

  /** Optional sparse helper overrides merged onto the current pose. */
  helpers?: readonly IAutoMovieHelperPose[];

  /**
   * Optional expression weight updates keyed by ARKit channel or morph target
   * name. A channel moves the joints the model binds to it and drives the
   * target of its name; a name that is neither is refused.
   */
  expressionWeights?: Readonly<Record<string, number>>;

  /** Optional chest compression override, metres. */
  compression?: number;
}

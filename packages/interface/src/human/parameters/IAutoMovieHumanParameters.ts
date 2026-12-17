import type { IAutoMovieHumanHeadIdentity } from "../head/IAutoMovieHumanHeadIdentity";
import type { IAutoMovieHumanExtremityDimensions } from "../limb/IAutoMovieHumanExtremityDimensions";
import type { IAutoMovieHumanPose } from "../rig/IAutoMovieHumanPose";
import type { IAutoMovieHumanPigmentation } from "../skin/IAutoMovieHumanPigmentation";
import type { IAutoMovieHumanAppearance } from "./IAutoMovieHumanAppearance";
import type { IAutoMovieHumanBodyParameters } from "./IAutoMovieHumanBodyParameters";

/**
 * A person's observations and an optional pose.
 *
 * AutoMovieHumanParameters.resolve keeps the pose outside the neutral author
 * identity. Direct observations take precedence over survey predictions.
 * Body defaults apply only at sites with neither. Other groups stay absent
 * when omitted. Admission does not establish that a particular skin supports
 * every observation or can realize the requested pose.
 */
export interface IAutoMovieHumanParameters {
  /** Body tapes, lengths, skeletal breadths, landmark heights and composition. */
  body: IAutoMovieHumanBodyParameters;

  /** Cranial and facial dimensions. */
  head: IAutoMovieHumanHeadIdentity;

  /** Independent hand and foot dimensions when supplied. */
  extremities?: IAutoMovieHumanExtremityDimensions;

  /** Skin, hair, brows, eyelashes and underwear choices. */
  appearance?: IAutoMovieHumanAppearance;

  /** Constitutive skin and iris pigmentation. */
  pigmentation?: IAutoMovieHumanPigmentation;

  /**
   * Joint angles in degrees, jaw distances in millimetres and dimensionless
   * tongue weights. Omitted channels use the evaluator's neutral defaults.
   */
  pose?: IAutoMovieHumanPose;
}

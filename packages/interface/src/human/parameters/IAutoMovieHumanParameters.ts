import type { IAutoMovieHumanAppearance } from "./IAutoMovieHumanAppearance";
import type { IAutoMovieHumanBodyParameters } from "./IAutoMovieHumanBodyParameters";
import type { IAutoMovieHumanExtremityDimensions } from "../limb/IAutoMovieHumanExtremityDimensions";
import type { IAutoMovieHumanHeadIdentity } from "../head/IAutoMovieHumanHeadIdentity";
import type { IAutoMovieHumanPigmentation } from "../skin/IAutoMovieHumanPigmentation";
import type { IAutoMovieHumanPose } from "../rig/IAutoMovieHumanPose";

/**
 * Complete Human input. Lengths, angles and unknown values retain each field's
 * documented units and meaning.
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
   * Clinical pose channels in degrees, except jaw distances in millimetres;
   * omitted channels use the evaluator's neutral defaults.
   */
  pose?: IAutoMovieHumanPose;
}

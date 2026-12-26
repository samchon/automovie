import type { IAutoMovieHumanHeadIdentity } from "../head/IAutoMovieHumanHeadIdentity";
import type { IAutoMovieHumanExtremityDimensions } from "../limb/IAutoMovieHumanExtremityDimensions";
import type { IAutoMovieHumanPigmentation } from "../skin/IAutoMovieHumanPigmentation";
import type { IAutoMovieHumanAppearance } from "./IAutoMovieHumanAppearance";
import type { IAutoMovieHumanBodyParameters } from "./IAutoMovieHumanBodyParameters";
import type { IAutoMovieHumanDesign } from "./IAutoMovieHumanDesign";

/**
 * A person's observations and optional shape intent.
 *
 * Direct observations take precedence over survey predictions. Body defaults
 * apply only at sites with neither. Other groups stay absent when omitted.
 * Admission does not establish that a particular skin supports every
 * observation.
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

  /** Applied after the neutral person has been measured and estimated. */
  design?: IAutoMovieHumanDesign;
}

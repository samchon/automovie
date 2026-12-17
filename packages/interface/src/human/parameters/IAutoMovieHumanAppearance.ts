import type { IAutoMovieHumanPair } from "../anatomy/IAutoMovieHumanPair";
import type { IAutoMovieHumanBrowAppearance } from "../face/IAutoMovieHumanBrowAppearance";
import type { IAutoMovieHumanEyelash } from "../face/IAutoMovieHumanEyelash";
import type { IAutoMovieHumanScalpHair } from "../skin/IAutoMovieHumanScalpHair";
import type { IAutoMovieHumanSkinAppearance } from "../skin/IAutoMovieHumanSkinAppearance";
import type { IAutoMovieHumanUnderwear } from "../skin/IAutoMovieHumanUnderwear";

/**
 * How a person looks on the surface beyond who they are: skin finish, scalp
 * hair, brows, lashes and underwear.
 *
 * Appearance is separate from {@link IAutoMovieHumanIdentity} because it changes
 * without changing the person: hair is cut and dyed, underwear is changed.
 * Constitutive pigmentation and anatomical form stay in the identity. These
 * fields describe surface choices and quantities rather than textures, strand
 * curves or card layouts.
 *
 * Store separately cut garments outside appearance. They retain their own
 * measurements, fabric and support when the wearer changes. An underwear
 * selection alone does not certify coverage on a posed surface.
 */
export interface IAutoMovieHumanAppearance {
  /** Skin surface finish. */
  skin: IAutoMovieHumanSkinAppearance;

  /** Scalp hair. */
  hair: IAutoMovieHumanScalpHair;

  /** Eyebrows. */
  browPair: IAutoMovieHumanPair<IAutoMovieHumanBrowAppearance>;

  /** Eyelashes. */
  lashPair: IAutoMovieHumanPair<IAutoMovieHumanEyelash>;

  /** Underwear. */
  underwear: IAutoMovieHumanUnderwear;
}

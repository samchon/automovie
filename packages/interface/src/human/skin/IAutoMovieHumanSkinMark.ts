import type { IAutoMovieHumanPlacedSkinMark } from "./IAutoMovieHumanPlacedSkinMark";
import type { IAutoMovieHumanSkinSites } from "./IAutoMovieHumanSkinSites";

/**
 * How one kind of mark shows on the skin. Every kind takes this one form.
 *
 * A seed fixes the place, the outline and the strength of every mark. A larger
 * amount adds marks or spreads them and never moves one. The other fields, the skin's colour and
 * the other kinds leave the pattern alone.
 */
export interface IAutoMovieHumanSkinMark {
  /**
   * How much of it there is, from none (0) to a severe case (1), dimensionless.
   * Marks fade in one after another as it grows, and a port-wine stain spreads.
   *
   * @minimum 0
   * @maximum 1
   */
  amount: number;

  /**
   * Pattern of this kind; omitted, the seed of the skin.
   *
   * @type uint32
   */
  seed?: number;

  /**
   * Diameter of the largest marks at the full amount in rest-surface millimetres; omitted, the
   * usual one of the kind. Smaller marks scale with it.
   *
   * @minimum 0.5
   * @maximum 200
   */
  sizeMm?: number;

  /**
   * Share of the kind's full change of colour and relief; omitted, 1.
   *
   * @minimum 0
   * @maximum 1
   */
  contrast?: number;

  /** Where it lies; omitted, the usual places of the kind. */
  sites?: IAutoMovieHumanSkinSites;

  /**
   * Marks at stated places, beside the scattered ones and whatever `amount` is. A person
   * with one mole has an amount of 0 and one mole here.
   */
  placed?: readonly IAutoMovieHumanPlacedSkinMark[];
}

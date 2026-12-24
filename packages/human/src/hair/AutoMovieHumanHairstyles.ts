import { HUMAN_CURLY_HAIR } from "../internal/hair-catalogue/HUMAN_CURLY_HAIR";
import { HUMAN_HANGING_HAIR } from "../internal/hair-catalogue/HUMAN_HANGING_HAIR";
import { HUMAN_ROPED_HAIR } from "../internal/hair-catalogue/HUMAN_ROPED_HAIR";
import { HUMAN_STANDING_HAIR } from "../internal/hair-catalogue/HUMAN_STANDING_HAIR";
import { HUMAN_THIN_HAIR } from "../internal/hair-catalogue/HUMAN_THIN_HAIR";
import { HUMAN_TIED_HAIR } from "../internal/hair-catalogue/HUMAN_TIED_HAIR";
import type { IHumanHairLook } from "../internal/hair-catalogue/IHumanHairLook";

/**
 * Hairstyles given as data, for any head.
 *
 * Each holds the style with a length, a curl and a hairline that suit it. Add a
 * colour for the scalp hair of a person, and change any field to make another:
 *
 * ```typescript
 * hair: { ...AutoMovieHumanHairstyles.highPonytail, length: 380, color: "black" }
 * ```
 */
export const AutoMovieHumanHairstyles = Object.freeze({
  ...HUMAN_STANDING_HAIR,
  ...HUMAN_HANGING_HAIR,
  ...HUMAN_CURLY_HAIR,
  ...HUMAN_TIED_HAIR,
  ...HUMAN_ROPED_HAIR,
  ...HUMAN_THIN_HAIR,
}) satisfies Readonly<Record<string, IHumanHairLook>>;

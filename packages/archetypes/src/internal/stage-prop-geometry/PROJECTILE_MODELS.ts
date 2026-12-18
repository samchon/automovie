import { AutoMovieArchetypeDensity } from "../../models/core/AutoMovieArchetypeDensity";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { PROJECTILE_ASH } from "./PROJECTILE_ASH";

/**
 * Each kind's read objects whole, the default first:
 *
 * - Arrows (Aston and Spencer, pp. 27-29): the Westminster Abbey arrow, 11 mm
 *   across at the shoulder and 50 g; AZ472/19, 62.5 g.
 * - Bolts: NMM 11461, 360 mm, its head 77 mm and its shaft 13.6 mm across
 *   (https://collectie.nmm.nl/nl/collectie/detail/227252/), its head as wide
 *   as the shaft its socket takes and its mass derived as the projectile's
 *   documentation states; Met 33754, 43.7 cm, its head 6.6 by 1.9 cm, 74 g
 *   (https://collectionapi.metmuseum.org/public/collection/v1/objects/33754).
 * - Round shot, "a solid sphere of cast-iron" (Roberts, Hand-book of Artillery,
 *   1863, https://gutenberg.org/cache/epub/71575/pg71575.txt): the 6-pdr.'s
 *   3.58 in and 6.1 lb, the 12-pdr.'s 4.52 in and 12.3 lb.
 */
export const PROJECTILE_MODELS: Readonly<{
  [K in AutoMovieArchetypeProjectile.Kind]?: Readonly<
    Record<
      AutoMovieArchetypeProjectile.IKindModels[K],
      Readonly<
        Partial<Record<AutoMovieArchetypeProjectile.Dimension, number>>
      >
    >
  >;
}> = {
  arrow: {
    westminster: { diameter: 0.011, mass: 0.05 },
    az472: { mass: 0.0625 },
  },
  bolt: {
    nmm11461: {
      length: 0.36,
      head: 0.077,
      diameter: 0.0136,
      headWidth: 0.0136,
      mass:
        Math.PI * (0.0136 / 2) ** 2 * (0.36 - 0.077) * PROJECTILE_ASH +
        ((0.0136 ** 2 * 0.077) / 3) * AutoMovieArchetypeDensity.STEEL,
    },
    met33754: { length: 0.437, head: 0.066, headWidth: 0.019, mass: 0.074 },
  },
  roundShot: {
    sixPounder: {
      diameter: 3.58 * AutoMovieArchetypeUnits.INCH,
      mass: 6.1 * AutoMovieArchetypeUnits.POUND,
    },
    twelvePounder: {
      diameter: 4.52 * AutoMovieArchetypeUnits.INCH,
      mass: 12.3 * AutoMovieArchetypeUnits.POUND,
    },
  },
};

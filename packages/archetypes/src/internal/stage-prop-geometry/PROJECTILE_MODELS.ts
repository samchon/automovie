import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";

/**
 * Projectiles by the measures their records state.
 *
 * A measure a record leaves out must come from the caller: `nmm11461` has no
 * head width and mass, and `met33754` no shaft diameter.
 *
 * @reference [Aston and Spencer, The Deane brother's Mary Rose Bow X1-3](https://keskustelu.primitiivijousi.fi/uploads/short-url/jbxr7WWexChfC3RBxRL26IK9gxF.pdf):
 *   pp. 27-29, the Westminster Abbey arrow, 11 mm across at the shoulder and
 *   50 g, and the arrow AZ472/19, 62.5 g.
 * @reference [Nationaal Militair Museum 11461](https://collectie.nmm.nl/nl/collectie/detail/227252/):
 *   a bolt's length, its head's length and its shaft's diameter.
 * @reference [Metropolitan Museum of Art, object 33754](https://collectionapi.metmuseum.org/public/collection/v1/objects/33754):
 *   a bolt's length, its head and its weight.
 * @reference [Roberts 1861, The Hand-Book of Artillery](https://gutenberg.org/cache/epub/71575/pg71575.txt):
 *   the diameter and the weight of a 6-pounder's and a 12-pounder's solid shot.
 */
export const PROJECTILE_MODELS = {
  arrow: {
    westminster: { diameter: 0.011, mass: 0.05 },
    az472: { mass: 0.0625 },
  },
  bolt: {
    nmm11461: {
      length: 0.36,
      head: 0.077,
      diameter: 0.0136,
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
} satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeProjectile.Kind,
      Readonly<
        Record<
          string,
          Readonly<
            Partial<Record<AutoMovieArchetypeProjectile.Dimension, number>>
          >
        >
      >
    >
  >
>;

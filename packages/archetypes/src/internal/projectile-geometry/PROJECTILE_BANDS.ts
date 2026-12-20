import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { ROCK_GRAVITY } from "../rock-geometry/ROCK_GRAVITY";
import { PROJECTILE_ARROW_SOURCE } from "./PROJECTILE_ARROW_SOURCE";
import { PROJECTILE_CARTRIDGE_SOURCE } from "./PROJECTILE_CARTRIDGE_SOURCE";
import { PROJECTILE_M67_SOURCE } from "./PROJECTILE_M67_SOURCE";
import { PROJECTILE_STONE_SOURCE } from "./PROJECTILE_STONE_SOURCE";

/**
 * Cited non-provisional bands for projectile dimensions by kind. Dimensions
 * whose primary records omit a value are left unbanded and required as
 * explicit author inputs.
 */
export const PROJECTILE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeProjectile.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeProjectile.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  ball: {},
  arrow: {
    length: AutoMovieArchetypeBand.metres(0.715, 0.854, PROJECTILE_ARROW_SOURCE),
  },
  bolt: {},
  roundShot: {},
  grenade: {
    diameter: AutoMovieArchetypeBand.metres(
      2.5 * AutoMovieArchetypeUnits.INCH,
      2.5 * AutoMovieArchetypeUnits.INCH,
      PROJECTILE_M67_SOURCE,
    ),
    length: AutoMovieArchetypeBand.metres(
      3.53 * AutoMovieArchetypeUnits.INCH,
      3.53 * AutoMovieArchetypeUnits.INCH,
      PROJECTILE_M67_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      14 * AutoMovieArchetypeUnits.OUNCE,
      14 * AutoMovieArchetypeUnits.OUNCE,
      PROJECTILE_M67_SOURCE,
    ),
  },
  cartridge: {
    length: AutoMovieArchetypeBand.metres(
      2.6 * AutoMovieArchetypeUnits.INCH,
      2.6 * AutoMovieArchetypeUnits.INCH,
      `${PROJECTILE_CARTRIDGE_SOURCE}: the bundle of ten 2.6 in long, the bundling box's "length that of the cartridge"`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      (13.2 * AutoMovieArchetypeUnits.OUNCE) / 10,
      (13.2 * AutoMovieArchetypeUnits.OUNCE) / 10,
      `${PROJECTILE_CARTRIDGE_SOURCE}: "Weight of 10 cartridges" 13.2 oz`,
    ),
  },
  stone: {
    mass: AutoMovieArchetypeBand.of("kg", 0.5, 1, PROJECTILE_STONE_SOURCE),
    gravity: ROCK_GRAVITY,
  },
};

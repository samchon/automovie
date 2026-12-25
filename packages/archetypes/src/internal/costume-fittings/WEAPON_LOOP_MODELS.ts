import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";

/**
 * A belt loop's rings by their inside diameter, metres. A back sleeve has no
 * ring and no models.
 *
 * @reference Varusteleka, Safariland Model 692S baton ring,
 *   https://varusteleka.com/en-us/products/safariland-model-692s-baton-ring-unissued:
 *   35 mm.
 * @reference Rothco, Two ring baton and flashlight holder,
 *   https://rothco.com/product/rothco-two-ring-baton-flashlight-holder: the
 *   inner ring's 1.5 in.
 * @reference High Speed Gear, Duty baton ring holder,
 *   https://www.highspeedgear.com/products/duty-baton-ring-holder: 1.5 in.
 */
export const WEAPON_LOOP_MODELS = {
  belt: {
    safariland692s: { aperture: 0.035 },
    rothco: { aperture: 1.5 * AutoMovieArchetypeUnits.INCH },
    highSpeedGear: { aperture: 1.5 * AutoMovieArchetypeUnits.INCH },
  },
} satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeWeaponLoop.Kind,
      Readonly<
        Record<string, Readonly<Partial<Record<AutoMovieArchetypeWeaponLoop.Dimension, number>>>>
      >
    >
  >
>;

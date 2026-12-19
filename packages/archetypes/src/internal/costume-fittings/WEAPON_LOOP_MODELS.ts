import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";

/**
 * Each kind's rings whole, the default first, by their opening inside:
 * Safariland 692S 35 mm
 * (https://varusteleka.com/en-us/products/safariland-model-692s-baton-ring-unissued),
 * Rothco 1.5 in
 * (https://rothco.com/product/rothco-two-ring-baton-flashlight-holder) and
 * High Speed Gear 1.5 in
 * (https://www.highspeedgear.com/products/duty-baton-ring-holder); a back
 * sleeve has none.
 */
export const WEAPON_LOOP_MODELS: Readonly<{
  [K in AutoMovieArchetypeWeaponLoop.Kind]?: Readonly<
    Record<
      AutoMovieArchetypeWeaponLoop.IKindModels[K],
      Readonly<
        Partial<Record<AutoMovieArchetypeWeaponLoop.Dimension, number>>
      >
    >
  >;
}> = {
  belt: {
    safariland692s: { aperture: 0.035 },
    rothco: { aperture: 1.5 * AutoMovieArchetypeUnits.INCH },
    highSpeedGear: { aperture: 1.5 * AutoMovieArchetypeUnits.INCH },
  },
};

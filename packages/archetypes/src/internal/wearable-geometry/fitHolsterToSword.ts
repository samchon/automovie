import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { HOLSTER_BLADE_FIT } from "./HOLSTER_BLADE_FIT";

/**
 * The length and width of a scabbard made to a read blade, each only where the
 * blade's source gives it.
 */
export function fitHolsterToSword(
  sword: Readonly<Partial<Record<AutoMovieArchetypeSword.Dimension, number>>>,
): AutoMovieArchetypeHolster.Fitted {
  return {
    ...(sword.bladeLength === undefined
      ? {}
      : {
          length: {
            operator: "+",
            left: sword.bladeLength,
            right: HOLSTER_BLADE_FIT.length,
          },
        }),
    ...(sword.bladeWidth === undefined
      ? {}
      : {
          width: {
            operator: "+",
            left: sword.bladeWidth,
            right: HOLSTER_BLADE_FIT.width,
          },
        }),
  };
}

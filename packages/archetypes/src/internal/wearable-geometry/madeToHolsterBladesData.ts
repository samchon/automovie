import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";
import { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";

import { HOLSTER_BLADES_DATA_FIT } from "./HOLSTER_BLADES_DATA_FIT";
import { HOLSTER_BLADES_DATA_WULFLUND } from "./HOLSTER_BLADES_DATA_WULFLUND";

/**
 * A scabbard's or a sheath's length and width made to one of `createSword`'s
 * read swords, whole.
 */
export function madeToHolsterBladesData(
  name: string,
  sword: Readonly<Partial<Record<AutoMovieArchetypeSword.Dimension, number>>>,
): AutoMovieArchetypeHolster.Fitted {
  return {
    length: AutoMovieArchetypeBand.metres(
      sword.bladeLength! + HOLSTER_BLADES_DATA_FIT.length,
      sword.bladeLength! + HOLSTER_BLADES_DATA_FIT.length,
      `${HOLSTER_BLADES_DATA_WULFLUND}, on the ${name}'s read ${sword.bladeLength} m blade`,
    ),
    width: AutoMovieArchetypeBand.metres(
      sword.bladeWidth! + HOLSTER_BLADES_DATA_FIT.width,
      sword.bladeWidth! + HOLSTER_BLADES_DATA_FIT.width,
      `${HOLSTER_BLADES_DATA_WULFLUND}, on the ${name}'s read ${sword.bladeWidth} m blade width`,
    ),
  };
}

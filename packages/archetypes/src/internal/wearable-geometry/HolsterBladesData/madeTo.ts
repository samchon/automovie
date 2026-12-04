import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeHolster } from "../../../weapons/AutoMovieArchetypeHolster";
import { AutoMovieArchetypeSword } from "../../../weapons/AutoMovieArchetypeSword";

import { FIT } from "./FIT";
import { WULFLUND } from "./WULFLUND";

/**
 * A scabbard's or a sheath's length and width made to one of `createSword`'s
 * read swords, whole.
 */
export function madeTo(
  name: string,
  sword: Readonly<Partial<Record<AutoMovieArchetypeSword.Dimension, number>>>,
): AutoMovieArchetypeHolster.Fitted {
  return {
    length: AutoMovieArchetypeBand.metres(
      sword.bladeLength! + FIT.length,
      sword.bladeLength! + FIT.length,
      `${WULFLUND}, on the ${name}'s read ${sword.bladeLength} m blade`,
    ),
    width: AutoMovieArchetypeBand.metres(
      sword.bladeWidth! + FIT.width,
      sword.bladeWidth! + FIT.width,
      `${WULFLUND}, on the ${name}'s read ${sword.bladeWidth} m blade width`,
    ),
  };
}

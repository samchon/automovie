import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { HOLSTER_BLADE_FIT } from "./HOLSTER_BLADE_FIT";
import { HOLSTER_WULFLUND_SOURCE } from "./HOLSTER_WULFLUND_SOURCE";

/**
 * A scabbard's or a sheath's length and width made to one of `createSword`'s
 * read swords, whole.
 */
export function fitHolsterToSword(
  name: string,
  sword: Readonly<Partial<Record<AutoMovieArchetypeSword.Dimension, number>>>,
): AutoMovieArchetypeHolster.Fitted {
  return {
    length: AutoMovieArchetypeBand.metres(
      sword.bladeLength! + HOLSTER_BLADE_FIT.length,
      sword.bladeLength! + HOLSTER_BLADE_FIT.length,
      `${HOLSTER_WULFLUND_SOURCE}, on the ${name}'s read ${sword.bladeLength} m blade`,
    ),
    width: AutoMovieArchetypeBand.metres(
      sword.bladeWidth! + HOLSTER_BLADE_FIT.width,
      sword.bladeWidth! + HOLSTER_BLADE_FIT.width,
      `${HOLSTER_WULFLUND_SOURCE}, on the ${name}'s read ${sword.bladeWidth} m blade width`,
    ),
  };
}

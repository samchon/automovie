import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";
import { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";

import { HOLSTER_BLADES_DATA_FIT } from "./HOLSTER_BLADES_DATA_FIT";
import { HOLSTER_BLADES_DATA_WULFLUND } from "./HOLSTER_BLADES_DATA_WULFLUND";

/**
 * A scabbard's or a sheath's length and width made to a blade of one of
 * `createSword`'s kinds, its bands moved out by the fit, provisional where the
 * blade's are.
 */
export function madeForHolsterBladesData(
  kind: AutoMovieArchetypeSword.Kind,
): AutoMovieArchetypeHolster.Fitted {
  const blade: Readonly<
    Partial<
      Record<AutoMovieArchetypeSword.Dimension, IAutoMovieArchetypeBand>
    >
  > = AutoMovieArchetypeSword.BANDS[kind];
  const length: IAutoMovieArchetypeBand = blade.bladeLength!;
  const width: IAutoMovieArchetypeBand = blade.bladeWidth!;
  return {
    length: AutoMovieArchetypeBand.metres(
      length.minimum + HOLSTER_BLADES_DATA_FIT.length,
      length.maximum + HOLSTER_BLADES_DATA_FIT.length,
      `${HOLSTER_BLADES_DATA_WULFLUND}, on ${length.source}`,
      length.provisional,
    ),
    width: AutoMovieArchetypeBand.metres(
      width.minimum + HOLSTER_BLADES_DATA_FIT.width,
      width.maximum + HOLSTER_BLADES_DATA_FIT.width,
      `${HOLSTER_BLADES_DATA_WULFLUND}, on ${width.source}`,
      width.provisional,
    ),
  };
}

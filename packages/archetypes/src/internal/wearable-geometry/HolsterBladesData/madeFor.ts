import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeHolster } from "../../../weapons/AutoMovieArchetypeHolster";
import { AutoMovieArchetypeSword } from "../../../weapons/AutoMovieArchetypeSword";

import { FIT } from "./FIT";
import { WULFLUND } from "./WULFLUND";

/**
 * A scabbard's or a sheath's length and width made to a blade of one of
 * `createSword`'s kinds, its bands moved out by the fit, provisional where the
 * blade's are.
 */
export function madeFor(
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
      length.minimum + FIT.length,
      length.maximum + FIT.length,
      `${WULFLUND}, on ${length.source}`,
      length.provisional,
    ),
    width: AutoMovieArchetypeBand.metres(
      width.minimum + FIT.width,
      width.maximum + FIT.width,
      `${WULFLUND}, on ${width.source}`,
      width.provisional,
    ),
  };
}

import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { SWORD_BANDS } from "../blade-geometry/SWORD_BANDS";
import { HOLSTER_BLADE_FIT } from "./HOLSTER_BLADE_FIT";
import { HOLSTER_WULFLUND_SOURCE } from "./HOLSTER_WULFLUND_SOURCE";

/**
 * A scabbard's or a sheath's length and width made to a blade of one of
 * `createSword`'s kinds, its bands moved out by the fit, provisional where the
 * blade's are.
 */
export function fitHolsterToBladeKind(
  kind: AutoMovieArchetypeSword.Kind,
): AutoMovieArchetypeHolster.Fitted {
  const blade: Readonly<
    Partial<
      Record<AutoMovieArchetypeSword.Dimension, IAutoMovieModelBand>
    >
  > = SWORD_BANDS[kind];
  const length: IAutoMovieModelBand = blade.bladeLength!;
  const width: IAutoMovieModelBand = blade.bladeWidth!;
  return {
    length: AutoMovieArchetypeBand.metres(
      length.minimum + HOLSTER_BLADE_FIT.length,
      length.maximum + HOLSTER_BLADE_FIT.length,
      `${HOLSTER_WULFLUND_SOURCE}, on ${length.source}`,
      length.provisional,
    ),
    width: AutoMovieArchetypeBand.metres(
      width.minimum + HOLSTER_BLADE_FIT.width,
      width.maximum + HOLSTER_BLADE_FIT.width,
      `${HOLSTER_WULFLUND_SOURCE}, on ${width.source}`,
      width.provisional,
    ),
  };
}

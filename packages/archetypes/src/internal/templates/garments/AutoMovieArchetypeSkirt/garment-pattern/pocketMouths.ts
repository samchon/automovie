import type { IAutoMovieGarmentLimit } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers } from "../../../../../templates/garments/AutoMovieArchetypeTrousers";
import { CHARLIE_POCKETS } from "./CHARLIE_POCKETS";
import { garmentLimits } from "./garmentLimits";
import { slitLimits } from "./slitLimits";

/** Where both pairs of pockets lie, with what the author states in place of its shares. */
export function pocketMouths(
  own: AutoMovieArchetypeTrousers.IParams["mouths"],
  active: { readonly front: boolean; readonly back: boolean } = { front: true, back: true },
): AutoMovieArchetypeTrousers.IMouths & { readonly limits: readonly IAutoMovieGarmentLimit[] } {
  const front = { ...CHARLIE_POCKETS.front, ...own?.front };
  const back = { ...CHARLIE_POCKETS.back, ...own?.back };
  const { clear, gap, plies } = { ...CHARLIE_POCKETS, ...own };
  return {
    front,
    back,
    clear,
    gap,
    plies,
    limits: !active.front && !active.back ? [] : [
      ...garmentLimits("mouths.front", front, active.front ? ["side"] : [], {
        minimum: 0,
        maximum: 1,
        reason: "a front mouth begins on the waist",
      }),
      ...garmentLimits("mouths.front", front, active.front ? ["bag"] : [], {
        above: 0,
        below: 1,
        reason: "a front bag ends between its mouth and the centre",
      }),
      ...garmentLimits("mouths.back", back, active.back ? ["centre", "below"] : [], { reason: "a back mouth has a place" }),
      ...garmentLimits("mouths.back", back, active.back ? ["width"] : [], { above: 0, reason: "a measure is positive" }),
      ...garmentLimits("mouths", { clear }, ["clear"], { above: 0, reason: "cloth is left beside a mouth" }),
      ...slitLimits("mouths", { gap, plies }),
    ],
  };
}

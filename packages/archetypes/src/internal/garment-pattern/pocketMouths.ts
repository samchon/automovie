import type { IAutoMovieGarmentLimit } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../models/garment/AutoMovieArchetypeTrousers";
import { CHARLIE_POCKETS } from "./CHARLIE_POCKETS";
import { garmentLimits } from "./garmentLimits";

/** Where both pairs of pockets lie, with what the author states in place of its shares. */
export function pocketMouths(
  own: Trousers.IParams["mouths"],
): Trousers.IMouths & { readonly limits: readonly IAutoMovieGarmentLimit[] } {
  const front = { ...CHARLIE_POCKETS.front, ...own?.front };
  const back = { ...CHARLIE_POCKETS.back, ...own?.back };
  return {
    front,
    back,
    limits: [
      ...garmentLimits("mouths.front", front, ["side"], {
        minimum: 0,
        maximum: 1,
        reason: "a front mouth begins on the waist",
      }),
      ...garmentLimits("mouths.front", front, ["bag"], {
        above: 0,
        below: 1,
        reason: "a front bag ends between its mouth and the centre",
      }),
      ...garmentLimits("mouths.back", back, ["centre", "below"], { reason: "a back mouth has a place" }),
      ...garmentLimits("mouths.back", back, ["width"], { above: 0, reason: "a measure is positive" }),
    ],
  };
}

import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { sitting } from "../contact-surfaces/sitting";
import type { ITackForm } from "./ITackForm";
import type { ITackWearer } from "./ITackWearer";
import { measureTack } from "./measureTack";
import { placeTackBack } from "./placeTackBack";

/**
 * A seat on the animal's own back where a saddle would sit, astride and mounted
 * from the near side.
 */
export function declareBareback(
  d: ITackWearer,
  { seatSize, seatWidth }: AutoMovieArchetypeEquid.IBareback,
): ITackForm {
  return {
    sites: [
      sitting({
        id: "seat",
        at: placeTackBack(d.saddleBehind, { z: seatSize / 2 }),
        depth: seatSize,
        width: seatWidth,
      }),
    ],
    ...measureTack("bareback", { seatSize, seatWidth }),
  };
}

import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { sitting } from "../contact-surfaces/sitting";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackWearer } from "./IEquineTackWearer";
import { measureEquineTack } from "./measureEquineTack";
import { placeEquineBack } from "./placeEquineBack";

/**
 * A seat on the animal's own back where a saddle would sit, astride and mounted
 * from the near side.
 */
export function declareEquineBareback(
  d: IEquineTackWearer,
  { seatSize, seatWidth }: AutoMovieArchetypeEquine.IBareback,
): IEquineTackForm {
  return {
    sites: [
      sitting({
        id: "seat",
        at: placeEquineBack(d.saddleBehind, { z: seatSize / 2 }),
        depth: seatSize,
        width: seatWidth,
      }),
    ],
    ...measureEquineTack("bareback", { seatSize, seatWidth }),
  };
}

import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { sitting } from "../contact-surfaces/sitting";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackWearer } from "./IEquineTackWearer";
import { measureEquineTack } from "./measureEquineTack";
import { placeEquineBack } from "./placeEquineBack";

/**
 * A pillion pad on the loins behind the riding saddle's cantle, with the
 * passenger's seat astride on it, entered from the near side.
 *
 * @param seatSize The length of the saddle that it lies behind, metres.
 */
export function declareEquinePillion(
  d: IEquineTackWearer,
  { depth, width, thick, gap }: AutoMovieArchetypeEquine.IPillion,
  seatSize: number,
): IEquineTackForm {
  return {
    ...measureEquineTack("saddle.pillion", { width }),
    parts: [
      {
        id: "pillionPad",
        color: d.colors.pillion,
        share: 0,
        shape: {
          type: "box",
          width,
          height: thick,
          depth,
        },
      },
    ],
    connections: [
      {
        parent: placeEquineBack(d.saddleBehind, {
          z: -seatSize / 2 - gap,
        }),
        child: { part: "pillionPad", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      sitting({
        id: "pillion",
        at: { part: "pillionPad", align: { y: "max", z: "max" } },
        depth,
        width,
      }),
    ],
  };
}

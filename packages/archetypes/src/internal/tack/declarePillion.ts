import { MEASURE } from "../authored-measures/MEASURE";
import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { sitting } from "../contact-surfaces/sitting";
import type { ITackForm } from "./ITackForm";
import type { ITackWearer } from "./ITackWearer";
import { measureTack } from "./measureTack";
import { placeTackBack } from "./placeTackBack";

/**
 * A pillion pad on the loins behind the riding saddle's cantle, with the
 * passenger's seat astride on it, entered from the near side.
 *
 * @param seatSize The length of the saddle that it lies behind, metres.
 */
export function declarePillion(
  d: ITackWearer,
  { depth, width, thick, gap }: AutoMovieArchetypeEquid.IPillion,
  seatSize: number,
): ITackForm {
  return {
    ...measureTack("saddle.pillion", { width }),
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
        parent: placeTackBack({
          z: MEASURE.less(MEASURE.times(-0.5, seatSize), gap),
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

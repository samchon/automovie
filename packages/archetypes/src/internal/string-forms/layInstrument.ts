import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { composedTurn } from "../part-templates/composedTurn";
import type { IInstrumentLay } from "./IInstrumentLay";

const { plus } = MEASURE;

/**
 * Stand an instrument up with its belly to the front, or lay it on its back with its neck along
 * `+X` and its `+X` side to the front.
 *
 * @param stance How it lies.
 * @param origin The place of its own origin, metres.
 */
export function layInstrument(
  stance: "upright" | "onBack",
  [x0, y0, z0]: IObjectPart.Point,
): IInstrumentLay {
  return stance === "upright"
    ? {
        at: (x, y, z) => [plus(x0, x), plus(y0, y), plus(z0, z)],
        turn: (own = OBJECT_TURNS.IDENTITY) => own,
      }
    : {
        at: (x, y, z) => [plus(x0, y), plus(y0, z), plus(z0, x)],
        turn: (own = OBJECT_TURNS.IDENTITY) => composedTurn(OBJECT_TURNS.Y_TO_POS_X, own),
      };
}

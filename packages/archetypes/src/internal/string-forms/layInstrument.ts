import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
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
        vector: (x, y, z) => [x, y, z],
        turn: OBJECT_TURNS.IDENTITY,
      }
    : {
        at: (x, y, z) => [plus(x0, y), plus(y0, z), plus(z0, x)],
        vector: (x, y, z) => [y, z, x],
        turn: OBJECT_TURNS.Y_TO_POS_X,
      };
}

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "./IObjectPart";
import { OBJECT_TURNS } from "./OBJECT_TURNS";

/**
 * The places of an open box of boards: its underside `rest`, its floor `inside` and its `mouth`.
 *
 * @param box The sizes that {@link openBoxPieces} takes.
 * @param matter The matter of its boards.
 */
export function boxSites(
  box: {
    readonly width: IObjectPart.Measure;
    readonly height: IObjectPart.Measure;
    readonly depth: IObjectPart.Measure;
    readonly wall: IObjectPart.Measure;
    readonly floor?: IObjectPart.Measure;
    readonly stand?: IObjectPart.Measure;
  },
  matter: IObjectPart.Matter,
): Record<"rest" | "inside" | "mouth", IObjectPart.ISite> {
  const stand: IObjectPart.Measure = box.stand ?? 0;
  const clear: IObjectPart.ISite["surface"] = {
    type: "rectangle",
    width: difference<string>(box.width, scaled<string>(2, box.wall)),
    depth: difference<string>(box.depth, scaled<string>(2, box.wall)),
  };
  return {
    rest: {
      at: [0, stand, 0],
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
      surface: { type: "rectangle", width: box.width, depth: box.depth },
      matter,
    },
    inside: {
      at: [0, sum<string>(stand, box.floor ?? box.wall), 0],
      surface: clear,
      matter,
    },
    mouth: { at: [0, sum<string>(stand, box.height), 0], surface: clear },
  };
}

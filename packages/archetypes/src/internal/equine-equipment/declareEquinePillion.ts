import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { EQUINE_SADDLE_PILLION } from "./EQUINE_SADDLE_PILLION";
import { EQUINE_SADDLE_SADDLE_GAP } from "./EQUINE_SADDLE_SADDLE_GAP";
import { EQUINE_SADDLE_SEAT_WIDTH } from "./EQUINE_SADDLE_SEAT_WIDTH";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { placeEquineBack } from "./placeEquineBack";

/**
 * A pillion pad on the loins behind the riding saddle's cantle, with the
 * passenger's seat astride on it, entered from the near side.
 */
export function declareEquinePillion({ d }: IEquineTackProps): IEquineTackForm {
  const { depth, thick } = EQUINE_SADDLE_PILLION;
  return {
    parts: [
      {
        id: "pillionPad",
        color: "#5b4030",
        share: 0,
        shape: {
          type: "box",
          width: EQUINE_SADDLE_SEAT_WIDTH,
          height: thick,
          depth,
        },
      },
    ],
    connections: [
      {
        parent: placeEquineBack({
          z: AutoMovieCoreModelCompiler.derive(
            {
              terms: [
                { factor: -0.5, powers: { seat: 1 } },
                { factor: -1, powers: { gap: 1 } },
              ],
            },
            { seat: d.seatSize, gap: EQUINE_SADDLE_SADDLE_GAP },
          ),
        }),
        child: { part: "pillionPad", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      {
        id: "pillion",
        kind: "seat",
        at: { part: "pillionPad", align: { y: "max", z: "max" } },
        depth,
        width: EQUINE_SADDLE_SEAT_WIDTH,
        astride: true,
        mount: "left",
      },
    ],
  };
}

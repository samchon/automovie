import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { placeEquineBack } from "./placeEquineBack";
import { sitting } from "../contact-surfaces/sitting";

/**
 * A pillion pad on the loins behind the riding saddle's cantle, with the
 * passenger's seat astride on it, entered from the near side.
 */
export function declareEquinePillion(
  d: IEquineTackProps<"double">,
): IEquineTackForm {
  const { depth, thick } = d.pillion;
  return {
    parts: [
      {
        id: "pillionPad",
        color: "#5b4030",
        share: 0,
        shape: {
          type: "box",
          width: d.seatWidth,
          height: thick,
          depth,
        },
      },
    ],
    connections: [
      {
        parent: placeEquineBack(d.saddleBehind, {
          z: -d.seatSize / 2 - d.pillion.gap,
        }),
        child: { part: "pillionPad", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      sitting({
        id: "pillion",
        at: { part: "pillionPad", align: { y: "max", z: "max" } },
        depth,
        width: d.seatWidth,
        astride: true,
        mount: "left",
      }),
    ],
  };
}

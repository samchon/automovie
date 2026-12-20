import { EQUINE_SADDLE_SEAT_WIDTH } from "./EQUINE_SADDLE_SEAT_WIDTH";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { declareEquineReins } from "./declareEquineReins";
import { placeEquineBack } from "./placeEquineBack";

/**
 * A bareback bridle: the two reins and a seat on the equid's own back where a
 * saddle would sit, astride and mounted from the near side.
 */
export function declareEquineBareback(
  d: IEquineTackProps<"bareback">,
): IEquineTackForm[] {
  return [
    {
      sites: [
        {
          id: "seat",
          kind: "seat",
          at: placeEquineBack(d.saddleBehind, {
            z: d.seatSize / 2,
          }),
          depth: d.seatSize,
          width: EQUINE_SADDLE_SEAT_WIDTH,
          astride: true,
          mount: "left",
        },
      ],
    },
    declareEquineReins(d),
  ];
}

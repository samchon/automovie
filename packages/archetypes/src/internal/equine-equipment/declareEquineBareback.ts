import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { declareEquineReins } from "./declareEquineReins";
import { placeEquineBack } from "./placeEquineBack";
import { sitting } from "../contact-surfaces/sitting";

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
        sitting({
          id: "seat",
          at: placeEquineBack(d.saddleBehind, {
            z: d.seatSize / 2,
          }),
          depth: d.seatSize,
          width: d.seatWidth,
          astride: true,
          mount: "left",
        }),
      ],
    },
    declareEquineReins(d),
  ];
}

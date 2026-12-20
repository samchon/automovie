import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import { EQUINE_SADDLE_TREE_STOCK } from "./EQUINE_SADDLE_TREE_STOCK";
import { EQUINE_SADDLE_TREE_WIDTHS } from "./EQUINE_SADDLE_TREE_WIDTHS";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { declareEquineReins } from "./declareEquineReins";
import { declareEquineSaddleTree } from "./declareEquineSaddleTree";
import { declareEquineStirrup } from "./declareEquineStirrup";
import { placeEquineBack } from "./placeEquineBack";
import { placeEquineBeside } from "./placeEquineBeside";

/**
 * The riding saddle with its two stirrups and the reins.
 *
 * @param trick Whether the pommel carries a trick saddle's outer grips.
 */
export function declareEquineSaddle(
  d: IEquineTackProps<"saddle" | "both" | "double" | "trick">,
  trick: boolean,
): IEquineTackForm[] {
  const { deck } = EQUINE_SADDLE_TREE_STOCK;
  // The stirrup bars, ahead of the saddle's middle.
  const bar: number = 0.05;
  const cheek: number = 0.75 * deck;
  const tread: number = deck - d.stirrupDrop;
  return [
    declareEquineSaddleTree(d, bar, trick),
    ...EQUINE_HARNESS_SIDES.map(([side, sign]) =>
      declareEquineStirrup({
        side,
        bar: (ahead) =>
          placeEquineBack(d.saddleBehind, {
            x: sign * EQUINE_SADDLE_TREE_WIDTHS.twist / 2,
            y: cheek,
            z: ahead,
          }),
        tread: (ahead) =>
          placeEquineBeside(
            placeEquineBack(d.saddleBehind, {
              y: tread,
              z: ahead,
            }),
            sign,
            0.03,
          ),
        ahead: bar,
        width: d.stirrupWidth,
        drop: d.stirrupDrop,
        letOut: d.letOut, takeUp: d.takeUp, swing: d.swing, segments: d.segments,
        color: "#4a3324",
      }),
    ),
    declareEquineReins(d),
  ];
}

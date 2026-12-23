import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { declareEquineReins } from "./declareEquineReins";
import { declareEquineSaddleTree } from "./declareEquineSaddleTree";
import { declareEquineStirrup } from "./declareEquineStirrup";

/**
 * The riding saddle with its two stirrups and the reins.
 */
export function declareEquineSaddle(
  d: IEquineTackProps<"saddle" | "both" | "double" | "trick">,
): IEquineTackForm[] {
  const { deck, bar, barHeight, twist } = d.fit.tree;
  const tread: number = deck - d.stirrupDrop;
  return [
    declareEquineSaddleTree(d, bar),
    ...EQUINE_HARNESS_SIDES.map(([side]) =>
      declareEquineStirrup({
        side,
        saddleBehind: d.saddleBehind,
        fit: d.fit.stirrup,
        across: twist,
        barHeight,
        treadHeight: tread,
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

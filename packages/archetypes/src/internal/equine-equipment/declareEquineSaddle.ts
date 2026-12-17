import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import { EQUINE_SADDLE_TREE_STOCK } from "./EQUINE_SADDLE_TREE_STOCK";
import { EQUINE_SADDLE_TREE_WIDTHS } from "./EQUINE_SADDLE_TREE_WIDTHS";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { declareEquineReins } from "./declareEquineReins";
import { declareEquineSaddleTree } from "./declareEquineSaddleTree";
import { declareEquineStirrup } from "./declareEquineStirrup";

/**
 * The riding saddle with its two stirrups and the reins.
 *
 * @param trick Whether the pommel carries a trick saddle's outer grips.
 */
export function declareEquineSaddle(
  props: IEquineTackProps,
  trick: boolean,
): IEquineTackForm[] {
  const { d, back, side: flank, saddle } = props;
  const { deck } = EQUINE_SADDLE_TREE_STOCK;
  const top: number = back + deck;
  const bar: number = saddle + 0.05;
  return [
    declareEquineSaddleTree(props, bar, trick),
    ...EQUINE_HARNESS_SIDES.map(([side, sign]) =>
      declareEquineStirrup({
        side,
        bar: {
          part: null,
          offset: {
            x: (sign * EQUINE_SADDLE_TREE_WIDTHS.twist) / 2,
            y: top - deck / 4,
          },
        },
        tread: { x: sign * (flank + 0.03), y: top - d.stirrupDrop, z: bar },
        width: d.stirrupWidth,
        drop: d.stirrupDrop,
        leathers: [
          HORSE_BANDS.stirrupDrop.minimum,
          HORSE_BANDS.stirrupDrop.maximum,
        ],
        color: "#4a3324",
      }),
    ),
    declareEquineReins(props),
  ];
}

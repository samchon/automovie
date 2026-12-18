import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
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
  props: IEquineTackProps,
  trick: boolean,
): IEquineTackForm[] {
  const { d } = props;
  const { deck } = EQUINE_SADDLE_TREE_STOCK;
  // The stirrup bars, ahead of the saddle's middle.
  const bar: number = 0.05;
  const cheek: number = sumArchetypeTerms([0.75, deck]);
  return [
    declareEquineSaddleTree(props, bar, trick),
    ...EQUINE_HARNESS_SIDES.map(([side, sign]) =>
      declareEquineStirrup({
        side,
        bar: (ahead) =>
          placeEquineBack({
            x: sumArchetypeTerms([sign * 0.5, EQUINE_SADDLE_TREE_WIDTHS.twist]),
            y: cheek,
            z: ahead,
          }),
        tread: (ahead) =>
          placeEquineBeside(
            placeEquineBack({
              y: sumArchetypeTerms([deck], [-1, d.stirrupDrop]),
              z: ahead,
            }),
            sign,
            0.03,
          ),
        ahead: bar,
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

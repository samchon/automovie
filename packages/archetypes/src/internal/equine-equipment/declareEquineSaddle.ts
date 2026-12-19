import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";
import { DIFFERENCE } from "../model-laws/DIFFERENCE";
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
  const cheek: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.75, powers: { deck: 1 } }] },
    { deck },
  );
  const tread: number = AutoMovieCoreModelCompiler.derive(DIFFERENCE, {
    a: deck,
    b: d.stirrupDrop,
  });
  return [
    declareEquineSaddleTree(props, bar, trick),
    ...EQUINE_HARNESS_SIDES.map(([side, sign]) =>
      declareEquineStirrup({
        side,
        bar: (ahead) =>
          placeEquineBack({
            x: AutoMovieCoreModelCompiler.derive(
              { terms: [{ factor: 0.5, powers: { sign: 1, twist: 1 } }] },
              { sign, twist: EQUINE_SADDLE_TREE_WIDTHS.twist },
            ),
            y: cheek,
            z: ahead,
          }),
        tread: (ahead) =>
          placeEquineBeside(
            placeEquineBack({
              y: tread,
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

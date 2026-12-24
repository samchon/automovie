import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackWearer } from "./IEquineTackWearer";
import { declareEquinePillion } from "./declareEquinePillion";
import { declareEquineSaddleTree } from "./declareEquineSaddleTree";
import { declareEquineStirrup } from "./declareEquineStirrup";
import { declareEquineTrick } from "./declareEquineTrick";
import { measureEquineRiding } from "./measureEquineRiding";

/**
 * The riding saddle with its two stirrups, and the pillion pad and the trick
 * rider's holds where its author states them.
 */
export function declareEquineSaddle(
  d: IEquineTackWearer,
  saddle: AutoMovieArchetypeEquine.ISaddle,
): IEquineTackForm[] {
  const { deck, bar, barHeight, twist } = d.fit.tree;
  const { pommelWidth = twist, pillion, trick } = saddle;
  return [
    { ...declareEquineSaddleTree(d, saddle, pommelWidth), ...measureEquineRiding("saddle", saddle) },
    ...EQUINE_HARNESS_SIDES.map(([side]) =>
      declareEquineStirrup({
        ...saddle,
        side,
        saddleBehind: d.saddleBehind,
        fit: d.fit.stirrup,
        across: twist,
        barHeight,
        treadHeight: deck - saddle.stirrupDrop,
        ahead: bar,
        color: d.colors.saddle,
        metal: d.colors.metal,
      }),
    ),
    ...(pillion ? [declareEquinePillion(d, pillion, saddle.seatSize)] : []),
    ...(trick ? [declareEquineTrick(d, trick, saddle.seatSize, pommelWidth)] : []),
  ];
}

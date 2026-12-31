import { MEASURE } from "../authored-measures/MEASURE";
import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { HARNESS_SIDES } from "./HARNESS_SIDES";
import type { ITackForm } from "./ITackForm";
import type { ITackWearer } from "./ITackWearer";
import { declarePillion } from "./declarePillion";
import { declareSaddleTree } from "./declareSaddleTree";
import { declareStirrup } from "./declareStirrup";
import { declareTrick } from "./declareTrick";
import { measureTackRiding } from "./measureTackRiding";

/**
 * The riding saddle with its two stirrups, and the pillion pad and the trick
 * rider's holds where its author states them.
 */
export function declareSaddle(
  d: ITackWearer,
  saddle: AutoMovieArchetypeEquid.ISaddle,
): ITackForm[] {
  const { deck, bar, barHeight, twist } = d.fit.tree;
  const { pommelWidth = twist, pillion, trick } = saddle;
  return [
    { ...declareSaddleTree(d, saddle, pommelWidth), ...measureTackRiding("saddle", saddle) },
    ...HARNESS_SIDES.map(([side]) =>
      declareStirrup({
        ...saddle,
        side,
        fit: d.fit.stirrup,
        across: twist,
        barHeight,
        treadHeight: MEASURE.less(deck, saddle.stirrupDrop),
        ahead: bar,
        color: d.colors.saddle,
        metal: d.colors.metal,
      }),
    ),
    ...(pillion ? [declarePillion(d, pillion, saddle.seatSize)] : []),
    ...(trick ? [declareTrick(d, trick, saddle.seatSize, pommelWidth)] : []),
  ];
}

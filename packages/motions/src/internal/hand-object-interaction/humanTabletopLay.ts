import type { IAutoMovieMotionHumanTabletop } from "@automovie/interface";

import type { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanTabletopPick } from "./humanTabletopPick";
import { humanTabletopPut } from "./humanTabletopPut";

/**
 * Lay cards at given places and attitudes, such as revealing them face up.
 * Parameter chain: The chain the laying continues.
 * Parameter params: The cards and each one's place.
 * Returns: The chain after the cards are laid.
 * When cards and places differ in number.
 */
export function humanTabletopLay(
  chain: AutoMovieMotionHumanChain,
  params: IAutoMovieMotionHumanTabletop.ILay,
): AutoMovieMotionHumanChain {
  if (params.cards.length !== params.places.length)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "places",
      value: params.places.length,
      feasible: {
        kind: "range",
        minimum: params.cards.length,
        maximum: params.cards.length,
        unit: "",
      },
      reason: "each laid card needs exactly one place",
      fix: "give one place per card",
    });
  const hand: IAutoMovieMotionHumanTabletop.ILay["hand"] =
    params.hand ?? "right";
  return params.cards.reduce(
    (
      next: AutoMovieMotionHumanChain,
      card: string,
      i: number,
    ): AutoMovieMotionHumanChain =>
      humanTabletopPut(humanTabletopPick(next, { prop: card, handle: "grip", hand, lift: 0.04 }), {
        prop: card,
        to: params.places[i]!.at,
        rotation: params.places[i]!.rotation,
        hand,
      }),
    chain,
  );
}

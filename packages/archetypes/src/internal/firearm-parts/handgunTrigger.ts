import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";

/**
 * The trigger of a handgun, whose face is pulled back toward the hand.
 *
 * @param reach From the backstrap at `z = 0` to its face, metres.
 * @param top The height of the grip's top, below which it hangs, metres.
 * @param travel How far it is pulled, metres.
 */
export function handgunTrigger(
  reach: IObjectPart.Measure,
  top: IObjectPart.Measure,
  travel: number,
  { width, height, depth, drop }: AutoMovieArchetypeHandgun.IBuild["trigger"],
): Omit<IPropPieces, "couplings"> {
  const face: IObjectPart.Point = [0, MEASURE.less(top, drop), reach];
  return {
    pieces: {
      trigger: boxPiece([width, height, depth], {
        matter: "steel",
        on: "trigger",
        at: [0, face[1], MEASURE.less(reach, 0.5 * depth)],
      }),
    },
    moves: {
      trigger: {
        type: "slide",
        at: face,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        range: [0, travel],
      },
    },
    sites: {
      trigger: {
        on: "trigger",
        at: face,
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width, depth: height },
        matter: "steel",
      },
    },
  };
}

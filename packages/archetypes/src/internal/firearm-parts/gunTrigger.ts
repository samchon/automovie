import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";

/**
 * The trigger of a gun whose muzzle points to `+Z`. Its face is pulled back toward the hand.
 *
 * @param face The height of the middle of its face and its place along `Z`, metres.
 * @param travel How far it is pulled, metres.
 * @param size Its size, metres.
 */
export function gunTrigger(
  face: { readonly y: IObjectPart.Measure; readonly z: IObjectPart.Measure },
  travel: number,
  size: Readonly<Record<"width" | "height" | "depth", number>>,
): Omit<IPropPieces, "couplings"> {
  const { width, height, depth } = size;
  const at: IObjectPart.Point = [0, face.y, face.z];
  const triggerFace: IObjectPart.ISite = {
    on: "trigger",
    at,
    turn: OBJECT_TURNS.Y_TO_POS_Z,
    surface: { type: "rectangle", width, depth: height },
    matter: "steel",
  };
  return {
    pieces: {
      trigger: boxPiece([width, height, depth], {
        matter: "steel",
        on: "trigger",
        at: [0, face.y, MEASURE.less(face.z, MEASURE.times(0.5, depth))],
      }),
    },
    moves: {
      trigger: { type: "slide", at, turn: OBJECT_TURNS.Y_TO_NEG_Z, range: [0, travel] },
    },
    sites: { trigger: triggerFace, triggerFace },
  };
}

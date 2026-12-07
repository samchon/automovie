import type {
  IAutoMovieHumanArmAxis,
  IAutoMovieHumanArmBones,
  IAutoMovieHumanArmPiece,
} from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";

/**
 * The fixed inputs of the spans.
 *
 * @param bones The bones, left frame.
 * @param axis The walk on the bones.
 * @param tapes The four tapes, mm.
 */
export function humanArmPiecesInputs(
  bones: IAutoMovieHumanArmBones.IBones,
  axis: IAutoMovieHumanArmAxis.IAxis,
  tapes: IAutoMovieHumanArmPiece.ITapes,
): IAutoMovieHumanArmPiece.IInputs {
  return {
    bones,
    axis,
    tapes,
    stylion: bones.forearm - HUMAN_ARM_BONES_STYLION_WRIST,
  };
}

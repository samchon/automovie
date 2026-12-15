import type {
  IAutoMovieHumanArmAxis,
  IAutoMovieHumanArmBones,
  IAutoMovieHumanArmPiece,
} from "@automovie/interface";

import { humanArmPiecesBuild } from "../../internal/arm/arm-pieces/humanArmPiecesBuild";
import { humanArmPiecesInputs } from "../../internal/arm/arm-pieces/humanArmPiecesInputs";

/**
 * The arm's spans as one list, proximal to distal, and the fixed inputs they
 * are built from.
 *
 * This is the only place that knows the order of the spans. Each span reads
 * only {@link IAutoMovieHumanArmPiece.IInputs}, and a boundary row is the
 * proximal span's, which its distal neighbour copies, so the list can also be
 * cut at any boundary and a span built alone.
 */
export namespace AutoMovieHumanArmPieces {
  /**
   * The fixed inputs of the spans.
   *
   * @param bones The bones, left frame.
   * @param axis The walk on the bones.
   * @param tapes The four tapes, mm.
   */
  export function inputs(
    bones: IAutoMovieHumanArmBones.IBones,
    axis: IAutoMovieHumanArmAxis.IAxis,
    tapes: IAutoMovieHumanArmPiece.ITapes,
  ): IAutoMovieHumanArmPiece.IInputs {
    return humanArmPiecesInputs(bones, axis, tapes);
  }

  /**
   * Every span, proximal to distal.
   *
   * @param input The fixed inputs.
   */
  export function build(
    input: IAutoMovieHumanArmPiece.IInputs,
  ): IAutoMovieHumanArmPiece[] {
    return humanArmPiecesBuild(input);
  }
}

import type { IAutoMovieHumanArmAxis, IAutoMovieHumanArmBones, IAutoMovieHumanArmPiece } from "@automovie/interface";
import { AutoMovieHumanArmBones } from "../../../generation/AutoMovieHumanArmBones";

export function inputs(
  bones: IAutoMovieHumanArmBones.IBones,
  axis: IAutoMovieHumanArmAxis.IAxis,
  tapes: IAutoMovieHumanArmPiece.ITapes,
): IAutoMovieHumanArmPiece.IInputs {
  return {
    bones,
    axis,
    tapes,
    stylion: bones.forearm - AutoMovieHumanArmBones.STYLION_WRIST,
  };
}

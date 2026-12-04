import type { IAutoMovieHumanArmBones, IAutoMovieHumanArmPiece } from "@automovie/interface";

export function insertion(inputs: IAutoMovieHumanArmPiece.IInputs): number {
  const bones: IAutoMovieHumanArmBones.IBones = inputs.bones;
  const distance: number = (bones.humerus - bones.acromionProjection) / 2;

  return inputs.axis.upper(distance);
}

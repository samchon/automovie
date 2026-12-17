import type {
  IAutoMovieHumanArmBones,
  IAutoMovieHumanArmPiece,
} from "@automovie/interface";

/**
 * Walk length of the insertion: midway between the acromion, which stands
 * the actual downward projection above the shoulder centre, and the elbow
 * centre. This retained proxy is distinct from the active half-AR site.
 *
 * @param inputs The fixed inputs.
 */
export function humanDeltoidSpanInsertion(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): number {
  const bones: IAutoMovieHumanArmBones.IBones = inputs.bones;
  const distance: number = (bones.humerus - bones.acromionProjection) / 2;

  return inputs.axis.upper(distance);
}

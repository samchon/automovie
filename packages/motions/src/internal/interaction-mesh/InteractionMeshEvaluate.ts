import type { IInteractionMeshEvaluation } from "./IInteractionMeshEvaluation";
import type { IInteractionMeshModel } from "./IInteractionMeshModel";

/**
 * The readers at a deformation: its energy, against the sides near at the last
 * model; and its model, with the sides near then.
 */
export interface InteractionMeshEvaluate {
  energy: (
    x: Float64Array,
    penalty: number,
    stiffness: number,
    near: readonly (number | undefined)[],
  ) => IInteractionMeshEvaluation;
  model: (
    x: Float64Array,
    penalty: number,
    stiffness: number,
  ) => IInteractionMeshModel;
}

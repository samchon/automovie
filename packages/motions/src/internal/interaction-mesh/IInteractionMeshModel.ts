import type { IHumanInteractionMeshStepRow } from "./IHumanInteractionMeshStepRow";
import type { IInteractionMeshEvaluation } from "./IInteractionMeshEvaluation";

/**
 * A deformation's evaluation with its model's rows.
 */
export interface IInteractionMeshModel {
  evaluation: IInteractionMeshEvaluation;
  terms: IHumanInteractionMeshStepRow[];

  /**
   * Each near side's altitude, at the side's own place.
   */
  near: readonly (number | undefined)[];
}

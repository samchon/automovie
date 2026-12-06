/**
 * Merit, exact feasibility and contraction of previously near sides.
 */
export interface IInteractionMeshEvaluation {
  /**
   * Laplacian deformation, equality penalty and active barrier energy.
   */
  energy: number;

  /**
   * The energy of the active barrier before applying its stiffness.
   */
  barrier: number;

  /**
   * The worst bone or contact residual in metres.
   */
  worst: number;

  /**
   * Number of elements that lost positive orientation.
   */
  flipped: number;

  /**
   * Whether a side already near its barrier moved closer during this trial.
   */
  closing: boolean;
}

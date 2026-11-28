/**
 * Admission and moving-boundary population facts returned by the wearable
 * resolver. These counts do not measure elapsed time, allocated bytes or solver
 * iterations.
 */
export interface IAutoMovieWearableSoftBudget {
  /** Zero-based admitted subject slot. */
  subjectIndex: number;

  /** Declared maximum simultaneous wearable subjects. */
  maxSubjects: number;

  /** Moving anchor count per step. */
  anchorsPerStep: number;

  /** Moving body-capsule count per step. */
  capsulesPerStep: number;

  /**
   * Resolved skin bones per step: the distinct bones the skin weights name,
   * zero without a skin.
   */
  bonesPerStep: number;

  /**
   * Total moving boundary records consumed for the seek: the anchors, capsules
   * and skin bones of every step.
   */
  boundaryRecords: number;
}

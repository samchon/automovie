import type { IRelationMeasure } from "./IRelationMeasure";

/** By how much a loop is open, as one distance and in its directions. */
export interface ILoopMeasure extends IRelationMeasure {
  /**
   * Metres by which each direction that the loop holds is missed, with their signs. All
   * of them are 0 exactly where the distance is, and near there they change evenly with
   * the pose.
   */
  readonly miss: (places: Float64Array) => readonly number[];
}

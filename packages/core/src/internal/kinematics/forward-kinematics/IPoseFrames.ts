/** Pose frames indexed by rig row. */
export interface IPoseFrames {
  /**
   * Each bone's local rotation, rest times articulation, four numbers a bone.
   */
  local: Float64Array;

  /**
   * Each bone's world rotation, four numbers a bone.
   */
  rotation: Float64Array;

  /**
   * Each bone's world position, model metres, three numbers a bone.
   */
  position: Float64Array;
}

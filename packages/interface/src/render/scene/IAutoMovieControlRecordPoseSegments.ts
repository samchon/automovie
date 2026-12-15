/**
 * Every bone-to-child segment of the scene's skeletons drawn as a line over
 * black, meshes hidden.
 */
export interface IAutoMovieControlRecordPoseSegments {
  /** The pass. */
  pass: "pose";

  /** Bone segments. */
  kind: "bone-segments";
}

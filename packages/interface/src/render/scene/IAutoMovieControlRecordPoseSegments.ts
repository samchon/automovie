/**
 * A line from each link to every one that hangs on it, for all rigs of the scene, drawn over
 * black with the meshes hidden.
 */
export interface IAutoMovieControlRecordPoseSegments {
  /** The pass. */
  pass: "pose";

  /** Bone segments. */
  kind: "bone-segments";
}

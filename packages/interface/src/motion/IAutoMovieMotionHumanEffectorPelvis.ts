/** The pelvis: the seat bones' midpoint or one hip. */
export interface IAutoMovieMotionHumanEffectorPelvis {
  /** The variant's tag. */
  type: "pelvis";
  /** The point; the seat bones when absent. */
  point?: "seat" | "leftHip" | "rightHip";
}

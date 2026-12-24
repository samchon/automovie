/**
 * The pelvis: the seat bones' midpoint or one hip.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanEffectorPelvis {
  /** The variant's tag. */
  type: "pelvis";
  /** The point; the seat bones when absent. */
  point?: "seat" | "leftHip" | "rightHip";
}

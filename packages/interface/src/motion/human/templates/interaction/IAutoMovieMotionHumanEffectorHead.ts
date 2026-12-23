/**
 * A head point.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanEffectorHead {
  /** The variant's tag. */
  type: "head";
  /** The point; the forehead when absent. */
  point?:
    | "forehead"
    | "crown"
    | "mouth"
    | "chin"
    | "back"
    | "templeLeft"
    | "templeRight"
    | "cheekLeft"
    | "cheekRight"
    | "earLeft"
    | "earRight";
}

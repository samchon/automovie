/** A head point. */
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

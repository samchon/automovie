/** A point of a soft prop's material that the fingers gather. */
export interface IAutoMovieMotionHumanGripMaterial {
  /** The variant's tag: `material`. */
  type: "material";
  /** The soft prop. */
  entity: string;
  /** Its free particle to hold; the one nearest the closing hand when absent. */
  particle?: number;
}

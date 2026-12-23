/**
 * A point of a soft prop's material that the fingers gather.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanGripMaterial {
  /** The variant's tag: `material`. */
  type: "material";
  /** The soft prop. */
  entity: string;
  /** Its free particle to hold; the one nearest the closing hand when absent. */
  particle?: number;
  /**
   * Whether the action pulls the material against a point fixed elsewhere, as
   * a lace tied around itself pulls against its eyelets. A soft prop that
   * holds no anchor is then refused. Not required when absent.
   */
  anchored?: boolean;
}

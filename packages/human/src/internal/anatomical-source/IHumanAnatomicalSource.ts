import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { IHumanAnatomicalDatum } from "./IHumanAnatomicalDatum";

/**
 * Immutable occurrence in one definition. The owner object is its local
 * identity token. Never join owners from two builds by comparing labels.
 *
 * Both point operations use millimetres. The clinical figure is right-handed
 * with +X anterior, +Y superior and +Z anatomical right.
 */
export interface IHumanAnatomicalSource extends IHumanAnatomicalDatum {
  /**
   * Parent-first declaration ordinal in this definition.
   *
   * @type int64
   * @minimum 0
   */
  readonly ordinal: number;
  /** Actual parent occurrence. Roots have no parent frame. */
  readonly ancestor: IHumanAnatomicalSource | null;
  /** Express a local point in the parent segment, or in figure mm at a root. */
  readonly toParent: (local: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;
  /** Verify the original attachment before applying any optional reflection. */
  readonly matches: (frame: IAutoMovieHumanSegmentFrame) => boolean;
  /** Map a segment-local position into the clinical figure. */
  readonly figure: (local: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;
  /** Recover a segment-local position from the clinical figure. */
  readonly local: (figure: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;
}

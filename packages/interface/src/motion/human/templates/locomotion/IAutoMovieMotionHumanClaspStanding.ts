import type { IAutoMovieMotionHumanClasp } from "../interaction/IAutoMovieMotionHumanClasp";

/** A clasp held while standing on one's own support. */
export interface IAutoMovieMotionHumanClaspStanding
  extends IAutoMovieMotionHumanClasp.IBase {
  /** Discriminant of the standing clasp. */
  type: "standing";

  /** Never present: a standing clasp rides no carrier. */
  on?: never;

  /** Never present: a standing clasp has no carrier contact. */
  frame?: never;
}

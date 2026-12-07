import type { IAutoMovieVector3 } from "@automovie/interface";

import type { EquineExpressionConstantsHeading } from "../equine-animation-data/EquineExpressionConstantsHeading";

/** A head cue with the reader of its target, when it faces one. */
export interface IEquineExpressionAim {
  /** The head cue. */
  cue: EquineExpressionConstantsHeading;

  /** The target's world point at a film second; undefined for a carriage. */
  aim: ((t: number) => IAutoMovieVector3) | undefined;
}

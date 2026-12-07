import type { IAutoMovieVector3 } from "@automovie/interface";

import type { EquineExpressionConstantsHeld } from "../equine-animation-data/EquineExpressionConstantsHeld";

/** A held expression cue with its envelope and its authored carriage, resolved once. */
export interface IEquineExpressionChannel {
  /** The held cue. */
  cue: EquineExpressionConstantsHeld;

  /** The cue's share at a film second, in [0, 1]. */
  envelope: (t: number) => number;

  /** An ear cue's authored ear direction; otherwise undefined. */
  ear: IAutoMovieVector3 | undefined;

  /** A tail cue's authored raise, degrees; otherwise undefined. */
  raise: number | undefined;
}

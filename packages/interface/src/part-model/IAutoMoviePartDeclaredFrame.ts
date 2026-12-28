import type { IAutoMoviePartFrame } from "./IAutoMoviePartFrame";
import type { IAutoMoviePartFrameFacing } from "./IAutoMoviePartFrameFacing";
import type { IAutoMoviePartFrameTurns } from "./IAutoMoviePartFrameTurns";

/**
 * Rigid coordinate frame as authored on a part declaration: explicit unit quaternion,
 * facing directions (optionally aimed at another port), or ordered elemental turns.
 *
 * Compiled results always publish the resolved {@link IAutoMoviePartFrame}.
 */
export type IAutoMoviePartDeclaredFrame =
  | IAutoMoviePartFrame
  | IAutoMoviePartFrameFacing
  | IAutoMoviePartFrameTurns;

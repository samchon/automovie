import type { IAutoMovieShotCue } from "./IAutoMovieShotCue";
import type { IAutoMovieShotFrame } from "./IAutoMovieShotFrame";
import type { IAutoMovieShotInstant } from "./IAutoMovieShotInstant";
import type { IAutoMovieShotSecond } from "./IAutoMovieShotSecond";

/** A source endpoint before placement. */
export type IAutoMovieShotBound =
  | IAutoMovieShotSecond
  | IAutoMovieShotFrame
  | IAutoMovieShotInstant
  | IAutoMovieShotCue;

import type { IAutoMovieShotCue } from "./IAutoMovieShotCue";
import type { IAutoMovieShotFrame } from "./IAutoMovieShotFrame";
import type { IAutoMovieShotInstant } from "./IAutoMovieShotInstant";
import type { IAutoMovieShotMoment } from "./IAutoMovieShotMoment";
import type { IAutoMovieShotSecond } from "./IAutoMovieShotSecond";

/**
 * A source endpoint before placement.
 *
 * A scene with a performance takes an instant or a cue, one with a staging takes
 * a moment. A second and a frame hold for both.
 */
export type IAutoMovieShotBound =
  | IAutoMovieShotSecond
  | IAutoMovieShotFrame
  | IAutoMovieShotInstant
  | IAutoMovieShotCue
  | IAutoMovieShotMoment;

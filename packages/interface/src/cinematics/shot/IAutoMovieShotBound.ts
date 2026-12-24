import type { IAutoMovieShotFrame } from "./IAutoMovieShotFrame";
import type { IAutoMovieShotMoment } from "./IAutoMovieShotMoment";
import type { IAutoMovieShotSecond } from "./IAutoMovieShotSecond";

/** A source endpoint before placement. */
export type IAutoMovieShotBound =
  | IAutoMovieShotSecond
  | IAutoMovieShotFrame
  | IAutoMovieShotMoment;

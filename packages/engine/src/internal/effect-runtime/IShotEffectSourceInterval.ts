import type { IAutoMovieShotEffect } from "@automovie/interface";

/** One shot effect with the half-open source-frame interval it owns. */
export interface IShotEffectSourceInterval {
  effect: IAutoMovieShotEffect;
  startFrame: number;
  endFrame: number;
}

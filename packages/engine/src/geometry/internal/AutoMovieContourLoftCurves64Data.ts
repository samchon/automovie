import { AutoMovieEngineCurveMath64 } from "../AutoMovieEngineCurveMath64";
import { AutoMovieEngineContourSlit64 } from "../AutoMovieEngineContourSlit64";

export namespace AutoMovieContourLoftCurves64Data {
  /*
   * Local vector aliases preserve the engine's complete binary64 arithmetic.
   */
  export const add: typeof AutoMovieEngineCurveMath64.add = AutoMovieEngineCurveMath64.add,
    sub: typeof AutoMovieEngineCurveMath64.sub = AutoMovieEngineCurveMath64.sub,
    mul: typeof AutoMovieEngineCurveMath64.scale = AutoMovieEngineCurveMath64.scale;

  /*
   * Three-dimensional projection helpers in one common physical chart.
   */
  /*
   * Stable private binding preserves internal call ownership across the public
   * facade.
   */
  export const closestPoint: typeof AutoMovieEngineContourSlit64.closest = AutoMovieEngineContourSlit64.closest;
}

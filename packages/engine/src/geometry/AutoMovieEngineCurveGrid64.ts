import type { IAutoMovieCurveGrid64 } from "@automovie/interface";

import * as implementation from "../internal/curve/engineCurveGrid64";

/** Deterministic interpolation and tessellation of corresponding curve paths. */
export namespace AutoMovieEngineCurveGrid64 {
  /** Tessellate one admitted curve grid. */
  export function tessellate(
    input: IAutoMovieCurveGrid64.IInput,
  ): IAutoMovieCurveGrid64.IResult {
    return implementation.tessellate(input);
  }
}

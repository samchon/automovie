import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAimedHingedSwivelResult } from "./IAimedHingedSwivelResult";

export type IAimedHingedSwivel = (
  theta: number,
  goal: IAutoMovieVector3,
) => IAimedHingedSwivelResult;

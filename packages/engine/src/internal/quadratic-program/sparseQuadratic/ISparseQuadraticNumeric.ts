import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

import type { IQuadraticData } from "../IQuadraticData";

/** Own the last numeric coefficients and their constant initialization. */
export interface ISparseQuadraticNumeric {
  p: Float64Array;
  a: Float64Array;
  q: Float64Array;
  scaled: IQuadraticData;
  rowScales: readonly Float64Array[];
  factor: IAutoMovieCreateQuadraticFactor.IResult;
  initialize: ReturnType<IAutoMovieCreateQuadraticFactor.IResult["update"]>;
  scaledScratch?: IQuadraticData;
}

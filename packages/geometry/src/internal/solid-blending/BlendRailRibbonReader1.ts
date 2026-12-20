import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IConstructionPortBandJet1 } from "../construction-port/IConstructionPortBandJet1";

/** First-order (`D1`) ribbon continuation reader matching `BlendRailRibbonReader` on `(p, s, v)`. */
export type BlendRailRibbonReader1 = (
  s: number,
  c: number,
) => IAutoMovieResult<IConstructionPortBandJet1, IAutoMovieGeometryError, null>;

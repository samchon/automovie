import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { CONSTRUCTION_PORT_BAND_REFLECTED } from "./CONSTRUCTION_PORT_BAND_REFLECTED";
import type { IConstructionPortBandCurve2 } from "./IConstructionPortBandCurve2";
import type { IConstructionPortBandJet1 } from "./IConstructionPortBandJet1";
import { constructionPortBandScale } from "./constructionPortBandScale";
import { constructionPortBandSide1 } from "./constructionPortBandSide1";
import { constructionPortBandSigma } from "./constructionPortBandSigma";

/** First-order (`D1`) reflection extension matching `extendKeptSideConstructionPortBand` bitwise on `(p, s, v)`. */
export function extendKeptSideConstructionPortBand1(
  surface: IAutoMovieSolidSurface,
  edge: IConstructionPortBandCurve2,
  direction: IConstructionPortBandCurve2,
  share: number,
  cachedZero?: ISolidSurfaceJet1,
  reuseEdge: boolean = true,
): IAutoMovieResult<IConstructionPortBandJet1, IAutoMovieGeometryError, null> {
  const [f, f1]: [number, number, number] = constructionPortBandSigma(share);
  const sampled: ReturnType<typeof constructionPortBandSide1> =
    constructionPortBandSide1(
      surface,
      edge,
      direction,
      f,
      CONSTRUCTION_PORT_BAND_REFLECTED,
      cachedZero,
      reuseEdge,
    );
  if (!sampled.success) return sampled;
  const j: IConstructionPortBandJet1 = sampled.value;
  return {
    ...sampled,
    value: {
      p: j.p,
      s: constructionPortBandScale(j.s, f1),
      v: j.v,
    },
  };
}

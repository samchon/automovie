import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { CONSTRUCTION_PORT_BAND_REFLECTED } from "./CONSTRUCTION_PORT_BAND_REFLECTED";
import type { IConstructionPortBandCurve2 } from "./IConstructionPortBandCurve2";
import type { IConstructionPortBandJet2 } from "./IConstructionPortBandJet2";
import { constructionPortBandScale } from "./constructionPortBandScale";
import { constructionPortBandSide } from "./constructionPortBandSide";
import { constructionPortBandSigma } from "./constructionPortBandSigma";

export function extendKeptSideConstructionPortBand(
  surface: IAutoMovieSolidSurface,
  edge: IConstructionPortBandCurve2,
  direction: IConstructionPortBandCurve2,
  share: number,
): IConstructionPortBandJet2 {
  const [f, f1, f2] = constructionPortBandSigma(share);
  const j: IConstructionPortBandJet2 = constructionPortBandSide(
    surface,
    edge,
    direction,
    f,
    CONSTRUCTION_PORT_BAND_REFLECTED,
  );
  return {
    p: j.p,
    s: constructionPortBandScale(j.s, f1),
    v: j.v,
    ss: AutoMovieEngineSolidVector.combine([
      [f1 * f1, j.ss],
      [f2, j.s],
    ]),
    sv: constructionPortBandScale(j.sv, f1),
    vv: j.vv,
  };
}

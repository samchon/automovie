import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IConstructionPortBandJet1 } from "./IConstructionPortBandJet1";
import { constructionPortBandScale } from "./constructionPortBandScale";
import { constructionPortBandSigma } from "./constructionPortBandSigma";
import { createConstructionPortBandHermite } from "./createConstructionPortBandHermite";

/** First-order (`D1`) side weight matching `createConstructionPortBandWeigh` bitwise on `(p, s, v)`. */
export function createConstructionPortBandWeigh1(
  E: IConstructionPortBandJet1,
  t: number,
  sign: 1 | -1,
): IConstructionPortBandJet1 {
  const [W, W1]: [number, number, number] = createConstructionPortBandHermite(
    t,
  );
  const [, g1]: [number, number, number] = constructionPortBandSigma(t);
  return {
    p: constructionPortBandScale(E.p, W),
    s: constructionPortBandScale(
      AutoMovieGeometrySolidVector.combine([
        [W1, E.p],
        [W * g1, E.s],
      ]),
      sign,
    ),
    v: constructionPortBandScale(E.v, W),
  };
}

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IConstructionPortBandJet2 } from "./IConstructionPortBandJet2";
import { constructionPortBandScale } from "./constructionPortBandScale";
import { constructionPortBandSigma } from "./constructionPortBandSigma";
import { createConstructionPortBandHermite } from "./createConstructionPortBandHermite";

/**
 * Weigh one side's blend term `W(t) E(sigma(t), c)` at its own share `t`.
 *
 * Cross derivatives turn into the band's share `s` by `ds / dt = sign`.
 */
export function createConstructionPortBandWeigh(
  E: IConstructionPortBandJet2,
  t: number,
  sign: 1 | -1,
): IConstructionPortBandJet2 {
  const [W, W1, W2]: [number, number, number] = createConstructionPortBandHermite(
    t,
  );
  const [, g1, g2]: [number, number, number] = constructionPortBandSigma(t);
  return {
    p: constructionPortBandScale(E.p, W),
    s: constructionPortBandScale(
      AutoMovieGeometrySolidVector.combine([
        [W1, E.p],
        [W * g1, E.s],
      ]),
      sign,
    ),
    ss: AutoMovieGeometrySolidVector.combine([
      [W2, E.p],
      [2 * W1 * g1 + W * g2, E.s],
      [W * g1 * g1, E.ss],
    ]),
    v: constructionPortBandScale(E.v, W),
    sv: constructionPortBandScale(
      AutoMovieGeometrySolidVector.combine([
        [W1, E.v],
        [W * g1, E.sv],
      ]),
      sign,
    ),
    vv: constructionPortBandScale(E.vv, W),
  };
}

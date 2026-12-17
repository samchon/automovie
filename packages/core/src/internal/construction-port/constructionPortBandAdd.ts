import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";
import type { IConstructionPortBandJet2 } from "./IConstructionPortBandJet2";

/** Sum two 2-jets. */
export function constructionPortBandAdd(
  a: IConstructionPortBandJet2,
  b: IConstructionPortBandJet2,
): IConstructionPortBandJet2 {
  return {
    p: AutoMovieCoreSolidVector.combine([
      [1, a.p],
      [1, b.p],
    ]),
    s: AutoMovieCoreSolidVector.combine([
      [1, a.s],
      [1, b.s],
    ]),
    v: AutoMovieCoreSolidVector.combine([
      [1, a.v],
      [1, b.v],
    ]),
    ss: AutoMovieCoreSolidVector.combine([
      [1, a.ss],
      [1, b.ss],
    ]),
    sv: AutoMovieCoreSolidVector.combine([
      [1, a.sv],
      [1, b.sv],
    ]),
    vv: AutoMovieCoreSolidVector.combine([
      [1, a.vv],
      [1, b.vv],
    ]),
  };
}

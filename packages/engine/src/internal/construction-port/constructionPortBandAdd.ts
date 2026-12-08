import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import type { IConstructionPortBandJet2 } from "./IConstructionPortBandJet2";

/** Sum two 2-jets. */
export function constructionPortBandAdd(a: IConstructionPortBandJet2, b: IConstructionPortBandJet2): IConstructionPortBandJet2 {
  return {
    p: AutoMovieEngineSolidVector.combine([
      [1, a.p],
      [1, b.p],
    ]),
    s: AutoMovieEngineSolidVector.combine([
      [1, a.s],
      [1, b.s],
    ]),
    v: AutoMovieEngineSolidVector.combine([
      [1, a.v],
      [1, b.v],
    ]),
    ss: AutoMovieEngineSolidVector.combine([
      [1, a.ss],
      [1, b.ss],
    ]),
    sv: AutoMovieEngineSolidVector.combine([
      [1, a.sv],
      [1, b.sv],
    ]),
    vv: AutoMovieEngineSolidVector.combine([
      [1, a.vv],
      [1, b.vv],
    ]),
  };
}

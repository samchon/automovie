import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ICurveKnot } from "./ICurveKnot";

/** A writer of keyed cubics for one laying of the bases. */
export interface IKeyedCurves {
  (
    name: string,
    kind: IAutoMovieStagedCurve["kind"],
    knots: readonly ICurveKnot[],
  ): IAutoMovieStagedCurve;
}

export namespace IKeyedCurves {
  export interface IWay {
    readonly name: string;
    readonly knots: readonly ICurveKnot[];
    readonly curve: IAutoMovieStagedCurve;
  }
}

import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ICurveKnot } from "./ICurveKnot";

/** A writer of keyed cubics for one laying of the bases. */
export interface IKeyedCurves {
  (
    name: string,
    kind: IAutoMovieStagedCurve["kind"],
    knots: readonly ICurveKnot[],
    fit?: IKeyedCurves.IFit,
  ): IAutoMovieStagedCurve;
}

export namespace IKeyedCurves {
  /** The admissible error in the track's own unit when a cubic exceeds its clock. */
  export interface IFit {
    readonly tolerance: number;
    readonly unsupported: (start: number, end: number) => void;
  }

  export interface IWay {
    readonly tolerance?: number;
    readonly unsupported?: true;
    readonly name: string;
    readonly knots: readonly ICurveKnot[];
    readonly curve: IAutoMovieStagedCurve;
  }
}

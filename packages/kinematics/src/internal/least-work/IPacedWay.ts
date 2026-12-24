import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ICurveKnot } from "./ICurveKnot";

/** The movement of one base before its end is looked at. */
export interface IPacedWay {
  /** Its curve, or `null` when its only key is a value that is kept. */
  readonly way: IAutoMovieStagedCurve | null;

  /** Where it ends. */
  readonly end: ICurveKnot;

  /** Seconds of the last piece of its movement, or `null` when it has none. */
  readonly last: number | null;
}

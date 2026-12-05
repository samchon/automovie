import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";

/** The given wrist's discrete fits and its refined position. */
export interface IGiven {
  key(t: number, first: boolean): IHumanLimbKey;
  position(times: readonly number[], end: number): IAutoMovieMotionHumanPreparedCurve;
}

import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";

/** Locate a fixed input that cannot be used to prepare a query. */
export function refuseContinuousContact<Kind extends "pair" | "times">(
  type: Kind,
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<Kind> {
  return { success: false, type, axis, value, feasible: null, fix };
}

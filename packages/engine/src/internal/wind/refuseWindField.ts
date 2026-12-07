import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";

export function refuseWindField(
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<"gusts"> {
  return { success: false, type: "gusts", axis, value, feasible: null, fix };
}

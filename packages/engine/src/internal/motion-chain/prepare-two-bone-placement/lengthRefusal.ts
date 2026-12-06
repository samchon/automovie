import type { IAutoMovieEngineRefusal } from "../../../motion/IAutoMovieEngineRefusal";

export function lengthRefusal(
  axis: "mid" | "end",
  value: number,
): IAutoMovieEngineRefusal<"length"> {
  return {
    success: false,
    type: "length",
    axis,
    value,
    feasible: null,
    fix: "Give the bone a positive length.",
  };
}

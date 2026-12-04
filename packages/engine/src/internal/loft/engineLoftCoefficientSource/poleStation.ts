import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

/*
 * Station of a real parameter pole, absent on its open side.
 */
export function poleStation(
  parameter: IAutoMovieConstructionOutlineParameter,
  end: "bottom" | "top",
): number | undefined {
  return parameter.type === "angle"
    ? parameter[end]
    : parameter.end === end
      ? parameter.pole
      : undefined;
}

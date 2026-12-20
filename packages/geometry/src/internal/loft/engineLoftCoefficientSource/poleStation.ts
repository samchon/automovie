import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

/** Station of a parameter pole, `undefined` on the open side. */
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

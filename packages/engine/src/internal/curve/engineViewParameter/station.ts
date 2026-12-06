import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

/** Invert an admitted in-span source parameter. */
export function station(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  x: number,
): number {
  if (parameter === undefined) return x;
  if (parameter.type === "root")
    return parameter.pole + (parameter.end === "bottom" ? 1 : -1) * x * x;
  const span: number = parameter.top - parameter.bottom;
  return x <= Math.PI / 2
    ? parameter.bottom + span * Math.sin(x / 2) ** 2
    : parameter.top - span * Math.sin((Math.PI - x) / 2) ** 2;
}

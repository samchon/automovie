import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

/** Whether two parameter maps have exactly equal endpoint data. */
export function same(
  a: IAutoMovieConstructionOutlineParameter,
  b: IAutoMovieConstructionOutlineParameter,
): boolean {
  return a.type === "root"
    ? b.type === "root" && a.pole === b.pole && a.end === b.end
    : b.type === "angle" && a.bottom === b.bottom && a.top === b.top;
}

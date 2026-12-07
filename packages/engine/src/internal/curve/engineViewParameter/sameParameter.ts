import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

/** Whether two maps have exactly equal endpoint data; copies count. */
export function sameParameter(
  source: IAutoMovieConstructionOutlineParameter,
  target: IAutoMovieConstructionOutlineParameter | undefined,
): boolean {
  return source.type === "root"
    ? target?.type === "root" &&
        source.pole === target.pole &&
        source.end === target.end
    : target?.type === "angle" &&
        source.bottom === target.bottom &&
        source.top === target.top;
}

import type { IAutoMovieModelOutputScale } from "@automovie/interface";

/**
 * The morph target that scales a skinned part along one of its axes. Its weight is what
 * the factor has over 1.
 */
export function skinScaleTarget({
  part,
  axis,
}: Pick<IAutoMovieModelOutputScale, "part" | "axis">): string {
  return `#scale.${axis} ${part}`;
}

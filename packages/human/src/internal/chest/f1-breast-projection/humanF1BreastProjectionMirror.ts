import type { IAutoMovieLoftRelief } from "@automovie/interface";

/**
 * The relief's reflection in the median plane: phases negated, so columns run in reverse, and the axis's z negated.
 */
export function humanF1BreastProjectionMirror(
  net: IAutoMovieLoftRelief,
  name: string,
): IAutoMovieLoftRelief {
  const heights: number[] = [];
  for (let k: number = 0; k < net.rows; ++k)
    for (let l: number = 0; l < net.columns; ++l)
      heights.push(net.heights[k * net.columns + (net.columns - 1 - l)]!);
  return {
    ...net,
    name,
    phases: { start: -net.phases.end, end: -net.phases.start },
    axis: [net.axis[0], net.axis[1], -net.axis[2]],
    heights,
  };
}

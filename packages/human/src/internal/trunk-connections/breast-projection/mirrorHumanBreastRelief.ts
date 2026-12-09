import type { IAutoMovieLoftRelief } from "@automovie/interface";

/**
 * Reflect a chest-wall relief across the bilateral median plane `z = 0`:
 * negate phase interval, reverse column order, and negate the cast axis's Z
 * component (`Derived` reflection).
 */
export function mirrorHumanBreastRelief(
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

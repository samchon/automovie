import type { IAutoMovieLoftRelief } from "@automovie/interface";

export function mirror(
  relief: IAutoMovieLoftRelief,
  name: string,
): IAutoMovieLoftRelief {
  const n: number = relief.columns;
  const heights: number[] = [];

  for (let i: number = 0; i < relief.rows; i++)
    for (let j: number = 0; j < n; j++)
      heights.push(relief.heights[i * n + (n - 1 - j)]!);

  return {
    ...relief,
    name,
    phases: {
      start: 2 * Math.PI - relief.phases.end,
      end: 2 * Math.PI - relief.phases.start,
    },
    axis: [relief.axis[0], relief.axis[1], -relief.axis[2]],
    heights,
  };
}

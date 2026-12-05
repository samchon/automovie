import type { IAutoMovieLoftRelief } from "@automovie/interface";

/**
 * A left window reflected onto the right (rule J6): phases `2 pi - t`, the
 * net's columns reversed, the axis' z negated.
 *
 * @param relief The left relief.
 * @param name The right relief's name.
 * @returns The right relief.
 */
export function humanTrunkReliefNetMirror(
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

import type { IStanceRun } from "./IStanceRun";

/**
 * Contiguous runs of admitted heights, as inclusive sample index ranges.
 */
export function stanceRuns(heights: readonly (number | null)[]): IStanceRun[] {
  const runs: IStanceRun[] = [];
  let start: number = -1;
  heights.forEach((height: number | null, index: number): void => {
    if (height !== null && start === -1) start = index;
    else if (height === null && start !== -1) {
      runs.push({ start, end: index - 1 });
      start = -1;
    }
  });
  if (start !== -1) runs.push({ start, end: heights.length - 1 });
  return runs;
}

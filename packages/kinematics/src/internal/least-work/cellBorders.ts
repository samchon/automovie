import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { CELLS_PER_SECOND } from "./CELLS_PER_SECOND";

/** List the seconds inside a time at which one cell ends and the next one begins, rising. */
export function cellBorders(
  { start, end }: IAutoMovieMotionInterval,
): readonly number[] {
  const first: number = Math.floor(start * CELLS_PER_SECOND);
  const count: number = Math.max(0, Math.ceil(end * CELLS_PER_SECOND) - first);
  return Array.from({ length: count }, (_, index: number): number => (first + index) / CELLS_PER_SECOND)
    .filter((second: number): boolean => second > start && second < end);
}

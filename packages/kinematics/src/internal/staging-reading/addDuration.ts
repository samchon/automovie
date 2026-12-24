import type {
  IAutoMovieResolvedDuration,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import type { IReading } from "./IReading";

/** Bound the seconds between two moments. Nothing is noted where one of them was not found. */
export function addDuration(
  { durations }: IReading,
  statement: IAutoMovieStagingAddress | null,
  from: number,
  to: number,
  least: number,
  most: number = Infinity,
  prefers: IAutoMovieResolvedDuration["prefers"] = null,
): void {
  if (from < 0 || to < 0 || (from === to && least <= 0 && most >= 0)) return;
  durations.push({ from, to, least, most, prefers, statement, limit: null });
}

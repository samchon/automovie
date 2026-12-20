import type {
  IAutoMovieChannelLimit,
  IAutoMovieClampOutcome,
  IAutoMovieClampViolation,
} from "@automovie/interface";

import { validateBoundWidth } from "./validateBoundWidth";
import { validateOrderedBounds } from "./validateOrderedBounds";

/** Project each channel component into its authored bounds and record crossings. */
export function applyKeyedChannelLimit(
  value: number[],
  limit: IAutoMovieChannelLimit,
  key: string,
): IAutoMovieClampOutcome {
  validateBoundWidth(limit.min, key, "min", value.length);
  validateBoundWidth(limit.max, key, "max", value.length);
  validateOrderedBounds(limit.min, limit.max, key);

  const out: number[] = value.slice();
  const violations: IAutoMovieClampViolation[] = [];
  for (let i: number = 0; i < out.length; ++i) {
    const lo: number | null =
      limit.min === null ? null : (limit.min[i] ?? null);
    if (lo !== null && out[i]! < lo) {
      violations.push({
        component: i,
        bound: "min",
        limit: lo,
        actual: out[i]!,
      });
      out[i] = lo;
    }
    const hi: number | null =
      limit.max === null ? null : (limit.max[i] ?? null);
    if (hi !== null && out[i]! > hi) {
      violations.push({
        component: i,
        bound: "max",
        limit: hi,
        actual: out[i]!,
      });
      out[i] = hi;
    }
  }
  return { value: out, violations };
}

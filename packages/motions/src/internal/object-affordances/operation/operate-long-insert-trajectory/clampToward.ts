import type { IRange as IOperateLongInsertTrajectoryRange } from "./IRange";

/**
 * A place moved from where it is toward a goal, as far as a range allows, never
 * back past where it started.
 * Parameter from: Where it is.
 * Parameter goal: Where it goes.
 * Parameter range: The places it may take.
 * Returns: The place it reaches.
 */
export function clampToward(
  from: number,
  goal: number,
  range: IOperateLongInsertTrajectoryRange,
): number {
  const reach: number = Math.min(range.hi, Math.max(range.lo, goal));
  return goal >= from ? Math.max(from, reach) : Math.min(from, reach);
}

import type { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { createHumanCountRefusal } from "./createHumanCountRefusal";

/** Round the requested count before comparing it with the floor. */
export function roundHumanRefusalCount(
  axis: string,
  value: number,
  minimum: number,
  Refusal: typeof AutoMovieMotionHumanRefusal,
): number {
  const count: number = Math.round(value);
  if (count >= minimum) return count;
  throw createHumanCountRefusal(axis, value, minimum, Refusal);
}

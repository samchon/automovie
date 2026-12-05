import type { ILineWalkFootprintsPace } from "./ILineWalkFootprintsPace";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Pace a line walk heel to toe.
 *
 * By default it takes enough foot lengths to cover the way, at least one.
 *
 * @param start Where the walk starts along the line, metres.
 * @param stop Where it stops along the line, metres.
 * @param foot The walker's foot length, metres.
 * @param asked The steps asked, if any.
 * @returns The steps and each step.
 * @throws When the steps are no whole number.
 */
export function lineWalkFootprintsPace(
  start: number,
  stop: number,
  foot: number,
  asked: number | undefined,
): ILineWalkFootprintsPace {
  const steps: number =
    asked ?? Math.max(1, Math.ceil(Math.abs(stop - start) / foot));
  AutoMovieMotionHumanRefusal.Bound.whole("steps", steps);
  return { steps, step: (stop - start) / steps };
}

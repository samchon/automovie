import type { ILineWalkFootprintsPace } from "./ILineWalkFootprintsPace";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Pace a line walk heel to toe: by default enough foot lengths to cover the
 * way along the line, at least one.
 * Parameter start: Where the walk starts along the line, metres.
 * Parameter stop: Where it stops along the line, metres.
 * Parameter foot: The walker's foot length, metres.
 * Parameter asked: The steps asked, if any.
 * Returns: The steps and each step.
 * When the steps are no whole number.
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

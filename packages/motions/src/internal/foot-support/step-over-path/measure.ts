import { WALK_ROOT_REFERENCE_HIP } from "../../locomotion/WALK_ROOT_REFERENCE_HIP";
import type { IClock as IStepOverPathClock } from "./IClock";
import { WINDOWS } from "./WINDOWS";

/*
 * A step over's footprints, timing and swings (`stepOver`): the obstacle's
 * checks, where each foot starts and lands, the swings' windows, and each
 * swing's shortest path over what its sole must clear, the taut string over the
 * obstacle (`AutoMovieMotionHumanClearance`).
 */

/** The two stock swing windows at the body's size and the chosen tempo. */
export function measure(
  hipHeight: number,
  tempo: number = 1,
): IStepOverPathClock {
  const duration: number = 2.4 *
    Math.sqrt(hipHeight / WALK_ROOT_REFERENCE_HIP) *
    tempo;
  return {
    duration,
    leading: { start: WINDOWS[0] * duration, end: WINDOWS[1] * duration },
    trailing: { start: WINDOWS[2] * duration, end: WINDOWS[3] * duration },
  };
}

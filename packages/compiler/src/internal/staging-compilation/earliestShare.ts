import type { IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsEasedStep } from "@automovie/kinematics";

import type { IPasses } from "./IPasses";

/**
 * Find the earliest share of its movement at which a freedom may meet its target, so that
 * what it still runs behind it fits into its room.
 *
 * The earlier it is met, the faster the freedom is for its way and its time. It is never met
 * before the movement is fastest, because one that still gains speed behind its target would
 * run on farther than it has come.
 *
 * @param way How far it goes to the target.
 * @param room How far it may go behind it, in the same unit.
 */
export function earliestShare(
  passes: Pick<IPasses, "shapeStep">,
  peak: number,
  way: number,
  room: number,
): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> {
  const shape = (
    share: number,
  ): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> =>
    passes.shapeStep({ peak, meets: { type: "share", share } });
  const done: number = way / (way + room);
  let found: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = shape(
    peak,
  );
  if (!found.success || found.value.done >= done) return found;
  let low: number = peak;
  let high: number = 1;
  for (let halving: number = 0; halving < HALVINGS; ++halving) {
    const middle: number = (low + high) / 2;
    found = shape(middle);
    if (!found.success) return found;
    if (found.value.done >= done) high = middle;
    else low = middle;
  }
  return shape(high);
}

/** Halvings after which two shares are the same number. */
const HALVINGS: number = 52;

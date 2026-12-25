import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { IPasses } from "../leg-solving/IPasses";

/**
 * Find the earliest share of its movement at which a freedom may meet its target, so that
 * what it still runs behind it fits into its room.
 *
 * The earlier it is met, the faster the freedom is for its way and its time. It is never met
 * before the movement is fastest, because one that still gains speed behind its target would
 * run on farther than it has come. The search ends as soon as it runs on as far as its room, within
 * the error that every judgement of its range allows.
 *
 * @param way How far it goes to the target.
 * @param room How far it may go behind it, in the same unit.
 * @param near How far past its room counts as none, in the same unit.
 */
export function earliestShare(
  passes: Pick<IPasses, "shapeStep">,
  peak: number,
  way: number,
  room: number,
  near: number,
): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> {
  const shape = (
    share: number,
  ): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> =>
    passes.shapeStep({ peak, meets: { type: "share", share } });
  let low: number = peak;
  let high: number = 1;
  for (let share: number = peak; ; share = (low + high) / 2) {
    const found: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = shape(
      share,
    );
    if (!found.success) return found;
    /** How far it goes on behind the target. */
    const beyond: number = way / found.value.done - way;
    const fits: boolean = beyond <= room + near;
    if (fits && (share === peak || beyond >= room - near)) return found;
    // Without any allowance the search ends where no number lies between both ends.
    if (share !== peak && (share === low || share === high)) return shape(high);
    if (fits) high = share;
    else low = share;
  }
}

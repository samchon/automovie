import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { IPasses } from "../leg-solving/IPasses";
import { MOST_PRODUCT } from "./MOST_PRODUCT";

/**
 * Find the earliest share of its movement at which a freedom may meet its target, so that
 * what it still runs behind it fits into its room.
 *
 * The earlier it is met, the faster the freedom is for its way and its time. One that may choose its begin
 * is not met before the movement is fastest, because it would still gain speed behind its target and
 * run on farther than it has come. One whose begin is stated has no other way to the same speed, so it may where
 * its room is that wide. The search ends as soon as it runs on as far as its room, within
 * the error that every judgement of its range allows.
 *
 * @param way How far it goes to the target.
 * @param room How far it may go behind it, in the same unit.
 * @param near How far past its room counts as none, in the same unit.
 * @param gains Whether it may still gain speed at its target.
 */
export function earliestShare(
  passes: Pick<IPasses, "shapeStep">,
  peak: number,
  way: number,
  room: number,
  near: number,
  gains: boolean = false,
): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> {
  /** How far it goes on behind the target. */
  const beyondOf = ({ done }: AutoMovieKinematicsEasedStep.IStep): number => way / done -
    way;
  let low: number = peak;
  let high: number = 1;
  const fastest: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = passes.shapeStep(
    { peak, meets: { type: "share", share: peak } },
  );
  if (!fastest.success) return fastest;
  if (beyondOf(fastest.value) <= room + near) {
    if (!gains || beyondOf(fastest.value) >= room - near) return fastest;
    const first: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = passes.shapeStep(
      { peak, meets: { type: "product", product: MOST_PRODUCT } },
    );
    if (!first.success || beyondOf(first.value) <= room + near) return first;
    low = first.value.share;
    high = peak;
  }
  for (;;) {
    const share: number = (low + high) / 2;
    // Without any allowance the search ends where no number lies between both ends.
    const isLast: boolean = share === low || share === high;
    const found: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = passes.shapeStep(
      { peak, meets: { type: "share", share: isLast ? high : share } },
    );
    if (!found.success || isLast) return found;
    const beyond: number = beyondOf(found.value);
    if (beyond > room + near) low = share;
    else if (beyond >= room - near) return found;
    else high = share;
  }
}

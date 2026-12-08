import type { IAutoMovieMotionHumanBearing } from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";
import { seated } from "./seated";

/**
 * Refuse a key that rests the body on no bearer region and on no locked hand.
 */
export function rested(
  key: IAutoMovieMotionHumanBearing.ICoupleKey,
  axis: string,
): void {
  if (
    (key.rests === undefined || key.on === undefined) &&
    seated(key).length === 0
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${axis}.rests`,
      value: key.rests ?? null,
      reason:
        "the key names no region the body rests on and no hand locked under it",
      fix: "name the resting regions, or lock a hand under a borne region with `at`",
    });
}

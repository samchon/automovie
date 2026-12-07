import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBearing,
} from "@automovie/interface";

import type {
  IHumanCarriedCouplingSeatSeat,
} from "../seat/IHumanCarriedCouplingSeatSeat";

/**
 * The hands of a key locked under a borne region: each clasp or own grip that
 * names where it closes.
 */
export function seated(
  key: IAutoMovieMotionHumanBearing.ICoupleKey,
): IHumanCarriedCouplingSeatSeat[] {
  function seat(
    hand: AutoMovieHumanSide,
    hold: IAutoMovieMotionHumanBearing.ICoupleHold | null,
  ): IHumanCarriedCouplingSeatSeat[] {
    return hold === null ||
      hold.grips.type === "borne" ||
      hold.grips.at === undefined
      ? []
      : [{ hand, at: hold.grips.at }];
  }
  return [...seat("left", key.holds[0]), ...seat("right", key.holds[1])];
}

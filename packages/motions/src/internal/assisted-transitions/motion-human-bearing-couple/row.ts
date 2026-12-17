import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanCarried,
} from "@automovie/interface";

import { SEAT_ON } from "./SEAT_ON";
import { seated } from "./seated";

/**
 * A key as the coupling's row.
 */
export function row(
  key: IAutoMovieMotionHumanBearing.ICoupleKey,
): IAutoMovieMotionHumanCarried.IRow {
  function hold(
    h: IAutoMovieMotionHumanBearing.ICoupleHold | null,
  ): IAutoMovieMotionHumanCarried.IHold | null {
    return h === null
      ? null
      : {
          region: h.place.region,
          offset: h.place.offset,
          ...(h.fingers === undefined ? {} : { fingers: h.fingers }),
          ...(h.shape === undefined ? {} : { shape: h.shape }),
        };
  }
  // A hand seat's resting regions are its first lock's, never read.
  const first: AutoMovieHumanoidRegion = seated(key)[0]?.at ?? "seat";
  return {
    mine: key.rests ?? first,
    theirs: key.on ?? SEAT_ON,
    turn: key.turn,
    pitch: key.pitch,
    legs: key.legs,
    ...(key.straddles === undefined ? {} : { straddles: key.straddles }),
    ...(key.arms === undefined ? {} : { arms: key.arms }),
    clings: key.clings,
    holds: [hold(key.holds[0]), hold(key.holds[1])],
    ...(key.rise === undefined ? {} : { rise: key.rise }),
  };
}

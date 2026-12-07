import type { IAutoMovieMotionHumanBearing } from "@automovie/interface";

import type {
  IHumanCarriedCouplingCoupleKeyed,
} from "../coupling/IHumanCarriedCouplingCoupleKeyed";
import type {
  IHumanCarriedCouplingSeatSeat,
} from "../seat/IHumanCarriedCouplingSeatSeat";
import { borneGrip } from "./borneGrip";
import { row } from "./row";
import { seated } from "./seated";

/**
 * A key as the solver's input: its row, its described grip then its nearer
 * ones, whether it rests on the floor, and the hands locked under a borne
 * region, on which a hand seat rests.
 */
export function keyed(
  key: IAutoMovieMotionHumanBearing.ICoupleKey,
  elbow: number,
): IHumanCarriedCouplingCoupleKeyed {
  const seats: IHumanCarriedCouplingSeatSeat[] = seated(key);
  return {
    row: row(key),
    ...(seats.length === 0
      ? {}
      : { seats, elbow, onHands: key.rests === undefined }),
    // A hand clasped on the other bearer holds no borne region, so the
    // solver neither fits it nor gives it a share.
    grips: [
      [borneGrip(key.holds[0]), borneGrip(key.holds[1])],
      ...(key.nearer ?? []),
    ],
    ground: key.ground ?? false,
  };
}

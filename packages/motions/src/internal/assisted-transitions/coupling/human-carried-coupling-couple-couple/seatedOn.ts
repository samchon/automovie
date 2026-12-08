import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type {
  IHumanCarriedCouplingSeatSeat,
} from "../../seat/IHumanCarriedCouplingSeatSeat";
import {
  prepareHumanCarriedCouplingSeatReach,
} from "../../seat/prepareHumanCarriedCouplingSeatReach";
import type { IPalmSeat } from "./IPalmSeat";

/**
 * A hand seat's locks, each with its palm's place on the standing bearer.
 */
export function seatedOn(
  bearer: IAutoMovieMotionHumanBody,
  seats: readonly IHumanCarriedCouplingSeatSeat[],
  elbow: number,
): IPalmSeat[] {
  if (seats.length === 0) return [];
  const reach: ReturnType<typeof prepareHumanCarriedCouplingSeatReach> =
    prepareHumanCarriedCouplingSeatReach(bearer);
  return seats.map(
    (seat: IHumanCarriedCouplingSeatSeat): IPalmSeat => ({
      ...seat,
      point: (seat.hand === "left" ? reach.left : reach.right)(elbow),
    }),
  );
}

import type { IAutoMovieMotionHumanCarried } from "@automovie/interface";

/**
 * A hand seat's hold place when nothing is borne: before the bearer's own hip,
 * where the seat forms.
 */
export function seatHold(
  region: "hipLeft" | "hipRight",
): IAutoMovieMotionHumanCarried.IHold {
  return { region, offset: { out: 0, up: 0.1, forward: 0.35 } };
}

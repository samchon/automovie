import { IAutoMovieInteractionEvent } from "@automovie/interface";

/**
 * Event order at one instant: cause before effect, pickup before release.
 */
export const EVENT_KIND_ORDER: Record<IAutoMovieInteractionEvent["kind"], number> = {
  contact: 0,
  hit: 1,
  fall: 2,
  grab: 3,
  attach: 4,
  detach: 5,
  release: 6,
};

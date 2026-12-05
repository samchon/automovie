import type { IAutoMovieMotionHumanSharedCarry } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Refuse a shared carry episode on its prop's axis (`sharedCarry.<prop>`),
 * with the reason it fails and the one fix every such refusal shares.
 */
export function refuseHumanSharedCarry(
  episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode,
  reason: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: `sharedCarry.${episode.prop}`,
    value: episode.prop,
    reason,
    fix: "prepare the same rigid episode and place its declared material roles",
  });
}

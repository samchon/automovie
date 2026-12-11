import type { IAutoMovieMotionHumanSharedCarry } from "@automovie/interface";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";


/**
 * Refuse a shared carry episode on its prop's axis (`sharedCarry.<prop>`),
 * with the reason it fails and the one fix every such refusal shares.
 */
export function refuseHumanSharedCarry(
  episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode,
  reason: string,
): never {
  throw createHumanMotionAbort({
    kind: "parameter",
    axis: `sharedCarry.${episode.prop}`,
    value: episode.prop,
    reason,
    fix: "prepare the same rigid episode and place its declared material roles",
  });
}

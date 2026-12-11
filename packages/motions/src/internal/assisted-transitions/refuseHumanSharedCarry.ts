import type { IAutoMovieMotionError, IAutoMovieMotionHumanSharedCarry, IAutoMovieResult, IAutoMovieVector3 } from "@automovie/interface";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import type { IHumanMotionAbortProps } from "../human-refusal-diagnostics/IHumanMotionAbortProps";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";


/**
 * Refuse a shared carry episode on its prop's axis (`sharedCarry.<prop>`),
 * with the reason it fails and the one fix every such refusal shares.
 */
export function refuseHumanSharedCarry(
  episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode,
  reason: string,
): never {
  throw createHumanMotionAbort(finding(episode, reason));
}

/** Return the shared carry's actual role or episode finding. */
export function sharedCarryFailure(
  episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode,
  reason: string,
  filmTime: number,
  point: IAutoMovieVector3,
  role?: IAutoMovieMotionHumanSharedCarry.IPreparedRole,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
  return refuseHumanMotion({
    ...finding(episode, reason),
    ...(role === undefined ? {} : { performer: role.subject, act: role.anchor }),
  }, filmTime, point);
}

function finding(episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode, reason: string): IHumanMotionAbortProps {
  return {
    kind: "parameter",
    axis: `sharedCarry.${episode.prop}`,
    value: episode.prop,
    reason,
    fix: "prepare the same rigid episode and place its declared material roles",
  };
}

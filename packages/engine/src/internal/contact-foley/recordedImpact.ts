import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieInteractionEvent,
  IAutoMovieShotEventContract,
} from "@automovie/interface";

/**
 * The shot's interaction event that records this contact's impact: one with a
 * velocity, inside the contract window, whose striker or struck body is a
 * subject, nearest the sampled second and first in shot order on a tie.
 */
export function recordedImpact(
  compiled: IAutoMovieCompiledShotSource,
  event: IAutoMovieShotEventContract,
  time: number,
): IAutoMovieInteractionEvent | undefined {
  let best: IAutoMovieInteractionEvent | undefined;
  for (const candidate of compiled.shot.events ?? []) {
    if (
      candidate.velocity === undefined ||
      candidate.time < event.window.from ||
      candidate.time > event.window.to
    )
      continue;
    const striker: string | null = candidate.object ?? candidate.actor;
    if (
      !event.subjects.some(
        (subject: string): boolean =>
          subject === striker || subject === candidate.target,
      )
    )
      continue;
    if (
      best === undefined ||
      Math.abs(candidate.time - time) < Math.abs(best.time - time)
    )
      best = candidate;
  }
  return best;
}

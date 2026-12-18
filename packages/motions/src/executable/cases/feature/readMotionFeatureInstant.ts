import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * The film second of a case's instant, or why the film has none.
 *
 * @param film The played film.
 * @param instant The instant.
 * @returns Film seconds, or a sentence that names the missing event.
 */
export function readMotionFeatureInstant(
  film: Pick<
    IAutoMovieMotionHumanPerformance.IView,
    "end" | "overlays" | "performers" | "segments"
  >,
  instant: IMotionFeatureCase.Instant,
): number | string {
  if (typeof instant !== "string" && instant.type === "film")
    return instant.bound === "start" ? 0 : film.end;
  const named: IMotionFeatureCase.IEvent =
    typeof instant === "string"
      ? { type: "event", subject: film.performers[0]!.subject, event: instant }
      : instant;
  const played: readonly IAutoMovieMotionHumanSegment[] = [
    ...film.segments(named.subject),
    ...film.overlays(named.subject),
  ];
  for (const segment of played) {
    if (named.action !== undefined && segment.name !== named.action) continue;
    const found: IAutoMovieMotionEvent | undefined = segment.motion.events.find(
      (event: IAutoMovieMotionEvent): boolean => event.name === named.event,
    );
    if (found !== undefined) return segment.offset + found.time;
  }
  return `${named.subject}${named.action === undefined ? "" : `.${named.action}`} publishes no event "${named.event}"`;
}

import type { IAutoMoviePerformanceReader } from "@automovie/interface";

import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/** Resolve a published event on the film clock, including overlay actions. */
export function readMotionFeatureInstant(
  film: IAutoMoviePerformanceReader,
  instant: IMotionFeatureCase.Instant,
  first?: string,
): number | string {
  if (typeof instant !== "string" && instant.type === "film")
    return film.interval[instant.bound];
  if (typeof instant !== "string" && instant.type === "share") {
    const from: number | string = readMotionFeatureInstant(film, instant.from, first);
    if (typeof from === "string") return from;
    const to: number | string = readMotionFeatureInstant(film, instant.to, first);
    return typeof to === "string" ? to : from + (to - from) * instant.share;
  }
  if (typeof instant === "string" && first === undefined) {
    const opening = film.read({ filmSecond: film.interval.start });
    if (!opening.success) return JSON.stringify(opening.errors);
    first = opening.value.performers[0]?.id;
    if (first === undefined) return "the film has no first performer";
  }
  const named: IMotionFeatureCase.IEvent = typeof instant === "string"
    ? { type: "event", subject: first!, event: instant } : instant;
  for (const action of film.actions) {
    if (action.performer !== named.subject || (named.action !== undefined && action.action !== named.action))
      continue;
    if (named.event === "start" || named.event === "end") return action.interval[named.event];
    const event = action.events.find((row) => row.name === named.event);
    if (event !== undefined) return event.filmSecond;
  }
  return `${named.subject}${named.action === undefined ? "" : `.${named.action}`} publishes no event "${named.event}"`;
}

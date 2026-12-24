import type { IAutoMoviePerformanceReader } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";

/** Every named frame that the facts of a shot's events measure. */
export function eventFrames(
  events: IBinding["shot"]["events"],
): IAutoMoviePerformanceReader.IFrameRequest[] {
  return (events ?? []).flatMap(({ predicates = [] }) => predicates.flatMap((
    fact,
  ) =>
    (fact.kind === "distance" ? [fact.from, fact.to] : fact.kind === "position" ? [fact.subject] : [])
      .flatMap((selector) => selector.kind === "feature" ? [selector.frame] : [])));
}

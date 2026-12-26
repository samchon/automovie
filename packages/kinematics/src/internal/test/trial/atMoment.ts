import type { AutoMovieResolvedNumbers, IAutoMovieInstantNamed } from "@automovie/interface";

/** A declared moment, or some seconds after it. */
export function atMoment(id: string, offset?: number): AutoMovieResolvedNumbers<IAutoMovieInstantNamed> {
  return { type: "instant", id, ...(offset === undefined ? {} : { offset }) };
}

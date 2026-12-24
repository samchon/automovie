import type { IAutoMovieInstantNamed } from "@automovie/interface";

/** A declared moment, or some seconds after it. */
export function atMoment(id: string, offset?: number): IAutoMovieInstantNamed {
  return { type: "instant", id, ...(offset === undefined ? {} : { offset }) };
}

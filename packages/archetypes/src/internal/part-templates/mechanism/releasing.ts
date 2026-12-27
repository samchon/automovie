import type { IAutoMovieRigChannel } from "@automovie/interface";

/** A release, a brake or another state from 0 to 1 that no member shows, at rest 0. */
export function releasing(id: string): IAutoMovieRigChannel {
  return { id, unit: "share", range: { least: 0, most: 1 }, rest: 0 };
}

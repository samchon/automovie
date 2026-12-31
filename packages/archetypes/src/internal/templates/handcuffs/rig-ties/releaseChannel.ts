import type { IAutoMovieRigChannel } from "@automovie/interface";

/**
 * A release that no part of the model shows, such as the cable behind a handle or
 * the reader of a gate: 0 while its catch holds, and anything above lets go.
 *
 * @param id The channel's id, which a staging sets.
 */
export function releaseChannel(id: string): IAutoMovieRigChannel {
  return { id, unit: "share", range: { least: 0, most: 1 }, rest: 0 };
}

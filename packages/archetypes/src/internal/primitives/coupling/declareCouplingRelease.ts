import type { IAutoMovieRigChannel } from "@automovie/interface";

/** A channel that no part shows, 0 while a catch holds and up to 1 when released. */
export function declareCouplingRelease(id: string): IAutoMovieRigChannel {
  return { id, unit: "share", range: { least: 0, most: 1 }, rest: 0 };
}

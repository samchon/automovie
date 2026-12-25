import type { IAutoMovieStagingInstant } from "@automovie/interface";


/** A moment at a fixed second. */
export function momentAt(id: string, second: number): IAutoMovieStagingInstant {
  return { type: "instant", id, at: { type: "second", second } };
}

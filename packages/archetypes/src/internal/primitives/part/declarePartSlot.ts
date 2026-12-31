import type { IAutoMoviePartSlot } from "@automovie/interface";

/** State one slot demand and optional caller name map. */
export function declarePartSlot(input: IAutoMoviePartSlot = {}): IAutoMoviePartSlot {
  return { ...input };
}

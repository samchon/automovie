import type { IAutoMoviePartRef } from "@automovie/interface";

/** Address one public name on a child occurrence. */
export function declarePartRef(use: string, name: string, key?: string): IAutoMoviePartRef {
  return key !== undefined ? { use, name, key } : { use, name };
}

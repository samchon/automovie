import type { IAutoMoviePartMount } from "@automovie/interface";

/** State one rigid rest mount on a separately declared carrier. */
export function declarePartAttach(input: IAutoMoviePartMount): IAutoMoviePartMount {
  return { ...input };
}

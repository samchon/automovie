import type { IAutoMoviePartCopy, IAutoMoviePartUse } from "@automovie/interface";

/** Keep the use and replace its copies with the stated keyed list. */
export function declarePartRepeat(
  use: IAutoMoviePartUse,
  copies: readonly IAutoMoviePartCopy[],
): IAutoMoviePartUse {
  return { ...use, copies };
}

import type { IAutoMoviePartUse } from "@automovie/interface";

/** Keep the use and state its course repetition unchanged. */
export function declarePartCourse(
  use: IAutoMoviePartUse,
  course: IAutoMoviePartUse["course"],
): IAutoMoviePartUse {
  return { ...use, course };
}

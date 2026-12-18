import type { IAutoMovieVector3 } from "@automovie/interface";

/** One copy's place on a course, in the repeat's frame. */
export interface IModelCoursePlace {
  /** Where it is, metres. */
  readonly position: IAutoMovieVector3;

  /** Its turn about `+Y`, degrees. */
  readonly heading: number;
}

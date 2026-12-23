import type { IAutoMovieStagingCoursePoints } from "./IAutoMovieStagingCoursePoints";
import type { IAutoMovieStagingCourseRate } from "./IAutoMovieStagingCourseRate";
import type { IAutoMovieStagingCourseRoute } from "./IAutoMovieStagingCourseRoute";
import type { IAutoMovieStagingCourseSurface } from "./IAutoMovieStagingCourseSurface";

/** What follows which way. */
export type IAutoMovieStagingCourse =
  | IAutoMovieStagingCoursePoints
  | IAutoMovieStagingCourseRoute
  | IAutoMovieStagingCourseSurface
  | IAutoMovieStagingCourseRate;

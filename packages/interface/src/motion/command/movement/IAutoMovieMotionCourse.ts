import type { IAutoMovieMotionCourseAscent } from "./IAutoMovieMotionCourseAscent";
import type { IAutoMovieMotionCourseFlight } from "./IAutoMovieMotionCourseFlight";
import type { IAutoMovieMotionCourseHop } from "./IAutoMovieMotionCourseHop";
import type { IAutoMovieMotionCourseJet } from "./IAutoMovieMotionCourseJet";
import type { IAutoMovieMotionCourseOrbit } from "./IAutoMovieMotionCourseOrbit";
import type { IAutoMovieMotionCoursePath } from "./IAutoMovieMotionCoursePath";
import type { IAutoMovieMotionCoursePlacement } from "./IAutoMovieMotionCoursePlacement";
import type { IAutoMovieMotionCoursePlaning } from "./IAutoMovieMotionCoursePlaning";
import type { IAutoMovieMotionCourseSail } from "./IAutoMovieMotionCourseSail";
import type { IAutoMovieMotionCourseStates } from "./IAutoMovieMotionCourseStates";
import type { IAutoMovieMotionCourseTrajectory } from "./IAutoMovieMotionCourseTrajectory";
import type { IAutoMovieMotionCourseTranslation } from "./IAutoMovieMotionCourseTranslation";

/**
 * What a moving root follows.
 *
 * @todo Waits for the engine to move a root along a path, ballistically or
 *   under declared forces. Then that source of a root path replaces this
 *   course.
 */
export type IAutoMovieMotionCourse =
  | IAutoMovieMotionCourseAscent
  | IAutoMovieMotionCourseFlight
  | IAutoMovieMotionCourseHop
  | IAutoMovieMotionCourseJet
  | IAutoMovieMotionCourseOrbit
  | IAutoMovieMotionCoursePath
  | IAutoMovieMotionCoursePlacement
  | IAutoMovieMotionCoursePlaning
  | IAutoMovieMotionCourseSail
  | IAutoMovieMotionCourseStates
  | IAutoMovieMotionCourseTrajectory
  | IAutoMovieMotionCourseTranslation;

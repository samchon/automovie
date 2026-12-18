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

/** What a moving root follows. */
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

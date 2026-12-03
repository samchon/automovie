import type { IAutoMovieMotionPreparationSuccess } from "./IAutoMovieMotionPreparationSuccess";
import type { IAutoMovieSchedule } from "./IAutoMovieSchedule";
import type { IAutoMovieScheduleCallbackRefusal } from "./IAutoMovieScheduleCallbackRefusal";
import type { IAutoMovieScheduleDiagnosis } from "./IAutoMovieScheduleDiagnosis";

/** Final schedule or the failure at the first placement that refused. */
export type IAutoMovieScheduleResult<E> =
  | IAutoMovieMotionPreparationSuccess<IAutoMovieSchedule>
  | IAutoMovieScheduleDiagnosis<E>
  | IAutoMovieScheduleCallbackRefusal;

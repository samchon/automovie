import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILandingDescentCourse } from "./ILandingDescentCourse";

/** A landing body's mass centre over its level support. */
export interface ILandingPressure {
  /** The mass centre at the touchdown, metres, `y` above the support. */
  readonly centre: IAutoMovieVector3;

  /** Its velocity there, metres per second. */
  readonly velocity: IAutoMovieVector3;

  /** The height above the support it rests at, metres. */
  readonly rest: number;

  /** The system its height settles on. */
  readonly descent: ILandingDescentCourse;

  /** The seconds it has to settle in. */
  readonly seconds: number;
}

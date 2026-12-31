import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingCoursePoints,
} from "@automovie/interface";

import type { IWay } from "./IWay";

/** One pass of a path in a cycle, with the seconds that shape it. */
export interface ITimedPass {
  /** Its place in the list of the ways. */
  readonly index: number;

  /** The way. */
  readonly way: IWay;

  /** Its course through the points behind the begin. */
  readonly course: AutoMovieResolvedNumbers<IAutoMovieStagingCoursePoints>;

  /** The seconds of both ends. */
  readonly from: number;
  readonly to: number;

  /** The second of each point behind the begin, the last one at the end. */
  readonly points: readonly number[];

  /** The second of each key of the attitude, none without keys. */
  readonly keys: readonly number[];

  /** The point that states its begin, or `null` where the start of its body does. */
  readonly first: AutoMovieResolvedNumbers<IAutoMovieStagingCoursePoints.IPoint> | null;
}

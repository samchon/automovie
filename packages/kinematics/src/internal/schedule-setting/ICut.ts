import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/** A staging whose time is divided. */
export interface ICut {
  /** The staging, without the statements that have no time at these seconds or whose body is not there. */
  readonly staging: IAutoMovieResolvedStaging;

  /** Its seconds and its phases. */
  readonly schedule: IAutoMovieResolvedSchedule;
}

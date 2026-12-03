import type { IAutoMovieScheduleSite } from "./IAutoMovieScheduleSite";

/** A placement the resolver's own checks rejected. */
export interface IAutoMovieScheduleDiagnosis<E> {
  readonly success: false;
  readonly type: "schedule";
  /** Engine diagnostic carrying its failed axis and accepted values. */
  readonly error: E;
  readonly site: IAutoMovieScheduleSite;
}

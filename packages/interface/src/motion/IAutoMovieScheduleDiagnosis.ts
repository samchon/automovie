import type { IAutoMovieScheduleSite } from "./IAutoMovieScheduleSite";

/** A placement the resolver's own checks rejected. */
export interface IAutoMovieScheduleDiagnosis<E> {
  /** Marks a refused placement. */
  readonly success: false;
  /** Discriminates a resolver diagnosis. */
  readonly type: "schedule";
  /** Engine diagnostic carrying its failed axis and accepted values. */
  readonly error: E;
  /** The authored placement that was rejected. */
  readonly site: IAutoMovieScheduleSite;
}

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";

/** What one relation keeps, with how its frames are turned on each other where it does not tell that itself. */
export interface ISettledContact {
  /** Its values. */
  readonly place: AutoMovieKinematicsContactPlacing.IPlace;

  /** The turn about `+Y` from `a` to `b` with which it was placed, degrees, or `null`. */
  readonly heading: number | null;
}

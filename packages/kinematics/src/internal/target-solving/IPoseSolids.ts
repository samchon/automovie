import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";

/** What a pose has to keep apart. */
export interface IPoseSolids {
  /** The solids with their pairs. */
  readonly solids: NonNullable<AutoMovieKinematicsPoseSolve.IProps["solids"]>;

  /** Number of the first link of every body among all links. */
  readonly first: Int32Array;
}

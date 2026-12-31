import type { AutoMoviePhysicsLooseGrouping } from "@automovie/physics";

/** Where finished movements had a body. */
export interface IReachedBody {
  /** Boxes around its links with their solids, also around those that came off. */
  readonly own: AutoMoviePhysicsLooseGrouping.IBoxes;

  /** Boxes around the matter of each of its loose parts that a run has stored, by the number of the part. */
  readonly matter: ReadonlyMap<number, AutoMoviePhysicsLooseGrouping.IBoxes>;
}

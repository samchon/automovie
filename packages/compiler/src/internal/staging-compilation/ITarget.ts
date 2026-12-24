import type { IAutoMovieResolvedPart } from "@automovie/interface";

/** A second at which statements begin, end or are wanted and no base states the pose. */
export interface ITarget {
  /** The second. */
  readonly second: number;

  /** Numbers of the statements whose moment it is and that need a pose there, rising. */
  readonly statements: readonly number[];

  /** Everything that the statements of this second let move. */
  readonly open: readonly IAutoMovieResolvedPart.IUnknown[];

  /** Numbers of the bodies whose root gets its place from this pose, because nothing else gives it. */
  readonly roots: readonly number[];
}

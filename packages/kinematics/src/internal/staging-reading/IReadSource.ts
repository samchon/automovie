import type { IAutoMovieResolvedReads } from "@automovie/interface";

/** What one comparison of a statement reads. */
export interface IReadSource {
  /** Links that are compared with each other. */
  readonly ends: IAutoMovieResolvedReads.IEnd[];

  /** Numbers of the unknowns that it reads by name, as `numberUnknowns` counts them. */
  readonly unknowns: number[];

  /** Whether the links are also compared with a place or an axis of the world. */
  world: boolean;
}

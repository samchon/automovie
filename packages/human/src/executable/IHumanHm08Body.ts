import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * MakeHuman's HM08 body in its rest pose, in Human axes: metres, `+X` to the
 * front, `+Y` up, `+Z` to the right.
 */
export interface IHumanHm08Body {
  /** XYZ triples of every HM08 vertex, the helpers included. */
  readonly positions: Float64Array;

  /** Triangles of the body without its helpers. */
  readonly indices: readonly number[];

  /** Triangles of the tongue. */
  readonly tongue: readonly number[];

  /** Centres of the `joint-*` cubes by their name without that prefix. */
  readonly joints: ReadonlyMap<string, AutoMovieVector3Tuple>;

  /** The bone of the standard rig that binds each vertex most. */
  readonly dominant: readonly (string | undefined)[];
}

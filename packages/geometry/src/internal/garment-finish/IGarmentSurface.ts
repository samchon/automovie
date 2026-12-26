import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/** A cloth mesh whose drawn vertices share the physical points they are sewn at. */
export interface IGarmentSurface {
  /** Physical point per drawn vertex. */
  readonly points: readonly number[];
  /** Flat coordinates per drawn vertex, `x` then `y`, in metres. */
  readonly flat: readonly number[];
  /** Counterclockwise triples of drawn vertices. */
  readonly indices: readonly number[];
  /** Number of physical points. */
  readonly count: number;
  /** Attachments expressed on this level's triangles and rims. */
  readonly sites?: readonly IAutoMovieGarmentTopology.ISite[];
  /** Pairs of points along which the cloth is folded sharply. */
  readonly creases: ReadonlySet<string>;

  /** Points at which a line that bounds the cloth turns a corner. */
  readonly corners: ReadonlySet<number>;
}

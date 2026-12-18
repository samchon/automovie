import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";

/** Rest mesh, anchored rows and transferred rows of a body weight transfer. */
export interface IHumanBodyWeightBinding {
  /** Neutral xyz triples in body metres. */
  positions: ArrayLike<number>;
  /** Neutral outward directions in the body frame, one per vertex. */
  normals: ArrayLike<number>;
  /** Triangle corners in vertex order. */
  indices: ArrayLike<number>;
  /** Anatomical landmark positions in the neutral body frame, metres. */
  jointPositions: ReadonlyMap<AutoMovieSkinJoint, AutoMovieVector3Tuple>;
  /** The first vertex at each seam position. */
  coincident: Int32Array;
  /** Joint names in skin slot order. */
  palette: readonly AutoMovieSkinJoint[];
  /** The inverse of the palette. */
  paletteIndex: ReadonlyMap<AutoMovieSkinJoint, number>;
  /** Four palette slots per vertex, aligned with `weights`. */
  boneIndices: ArrayLike<number>;
  /**
   * Four influences per vertex. A first seam copy that carries any is
   * anchored: the transfer keeps its row and leaves it out of `rows`. Four
   * zeros ask for a transferred row.
   */
  weights: ArrayLike<number>;
  /** The untruncated row of every first seam copy that is not anchored. */
  rows: IHumanBodyWeightDenseRows;
}

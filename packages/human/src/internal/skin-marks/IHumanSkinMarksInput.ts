import type { IAutoMovieMeshPhysicalVertices } from "@automovie/interface";

import type { IHumanSkinMarkField } from "./IHumanSkinMarkField";

/**
 * The rest skin and the fields seeded marks are drawn on.
 *
 * Every array is read during preparation only; the prepared marks keep their
 * own copies, so writing posed positions into a shared buffer afterwards
 * cannot move or regenerate a mark.
 */
export interface IHumanSkinMarksInput {
  /** Flat rest vertex positions `[x,y,z,...]` of the body mesh, metres. */
  positions: number[] | Float32Array;

  /** Triangle vertex indices, three per triangle. */
  indices: ArrayLike<number>;

  /**
   * Seam correspondence of the render vertices, as the body mesh declares it;
   * omitted, vertices on one nanometre position cell are one physical point.
   */
  physicalVertices?: IAutoMovieMeshPhysicalVertices;

  /**
   * Flat `[owner, station, phase]` material coordinate per vertex, as the
   * prepared skin emits it.
   */
  coordinates: ArrayLike<number>;

  /** Surface owner names by owner index. */
  owners: readonly string[];

  /** Every kind of mark to draw. Their order orders the tables and samples. */
  fields: readonly IHumanSkinMarkField[];

  /**
   * Radius of the disc each coverage sample averages on the rest surface,
   * millimetres: the footprint of one texel of the image the marks are drawn
   * into. Zero samples single points. An array gives one radius per triangle, for
   * an image whose charts differ in scale.
   */
  filterRadiusMm: number | ArrayLike<number>;
}

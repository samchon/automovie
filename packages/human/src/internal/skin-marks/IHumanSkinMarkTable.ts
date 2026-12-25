import type { IAutoMovieHumanSkinPoint } from "@automovie/interface";

/**
 * One mark field's seeded spots in canonical order, one entry per mark.
 *
 * A mark has three distinct identities. Its address names the random stream
 * that drew it, independent of vertex and triangle numbering. Its triangle and
 * weights locate its centre on this mesh, the binding posing reads. A packed
 * texture corner belongs to the chart layout, not to this table.
 */
export interface IHumanSkinMarkTable {
  /** Number of marks. */
  readonly count: number;

  /** Field contrast every mark of the table carries, in `[0, 1]`. */
  readonly contrast: number;

  /**
   * Two words per mark, low then high, of the 64-bit key of the triangle
   * holding its centre, hashed from that triangle's corner material
   * coordinates; zero for a mark put at a place.
   */
  readonly address: Uint32Array;

  /**
   * Draw index per mark in its field's stream: within its triangle, or in the list
   * of the marks put at a place.
   */
  readonly ordinal: Uint32Array;

  /** Triangle number, index offset divided by three, holding each centre. */
  readonly triangle: Int32Array;

  /**
   * Three barycentric weights per mark, in the mesh's corner order of its
   * triangle, non-negative and summing to one.
   */
  readonly weights: Float64Array;

  /** Rest centre per mark `[x,y,z,...]`, metres. */
  readonly centre: Float64Array;

  /** Radius per mark on the rest surface, millimetres. */
  readonly radiusMm: Float64Array;

  /** Share of the field's contrast per mark, in `(0, 1]`. */
  readonly share: Float32Array;

  /**
   * The centre of one mark as a skin point: the same weights of the posed
   * corners place it on the drawn surface under any pose and expression.
   */
  point(mark: number): IAutoMovieHumanSkinPoint;
}

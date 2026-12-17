import type { IHumanSkinCharts } from "./IHumanSkinCharts";

/** A rest surface laid out on one square image. */
export interface IHumanSkinUnwrap {
  /** Image edge, pixels. */
  readonly size: number;

  /** The charts every triangle was projected by. */
  readonly charts: IHumanSkinCharts;

  /**
   * Prepared vertex behind each split vertex. The first entries are the
   * prepared vertices in order. Copies made for a second chart follow them.
   */
  readonly sources: Int32Array;

  /** Split vertex per triangle corner, in the prepared triangle order. */
  readonly indices: Uint32Array;

  /**
   * Texture coordinates per split vertex. Image row zero is `v = 0`. A vertex
   * no triangle uses keeps zero.
   */
  readonly uvs: Float32Array;

  /** Pixels per metre of each chart along its tangent and bitangent. */
  readonly density: Float64Array;

  /**
   * Two numbers per chart: the pixel place of the chart frame's origin, so a
   * rest point `p` lies at pixel `origin + density (p . tangent, p . bitangent)`.
   */
  readonly origins: Float64Array;
}

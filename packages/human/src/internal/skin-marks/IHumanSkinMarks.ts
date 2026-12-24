import type { IHumanSkinMarkTable } from "./IHumanSkinMarkTable";

/**
 * Seeded marks of every requested field bound to one rest skin, with their
 * prefiltered coverage.
 */
export interface IHumanSkinMarks {
  /** Each field's marks, in the order of the fields; empty when none were drawn. */
  readonly tables: readonly IHumanSkinMarkTable[];

  /** Disc radius a coverage sample averages, millimetres, for the whole mesh or per triangle. */
  readonly filterRadiusMm: number | ArrayLike<number>;

  /**
   * Bytes of every array the marks retain after preparation; zero when no
   * mark was drawn.
   */
  readonly retainedBytes: number;

  /** One per triangle that a mark with relief reaches; null without any. */
  readonly raised: Uint8Array | null;

  /**
   * Whether any mark's support reaches `triangle`. Allows texel bakers to skip
   * bare triangles without computing barycentric weights.
   */
  readonly hasMarks: (triangle: number) => boolean;

  /**
   * Write each field's coverage at one rest surface point into `out`.
   *
   * Each value is the linear fraction of local colour a mark layer replaces,
   * in `[0, 1]`: the field contrast times the mark's own share and the part of
   * the filter disc it covers, composited over overlapping marks as
   * `1 - prod(1 - c)`. Blend pigment colours by it in linear RGB. The point is
   * fixed by the rest mesh alone, so a pose never changes a sample.
   *
   * @param triangle Triangle number, index offset divided by three.
   * @param w0 Barycentric weight of the triangle's first corner.
   * @param w1 Barycentric weight of its second corner.
   * @param w2 Barycentric weight of its third corner.
   * @param out Receives one coverage per field.
   * @throws RangeError For a triangle number outside the mesh.
   */
  sample(
    triangle: number,
    w0: number,
    w1: number,
    w2: number,
    out: number[] | Float64Array,
  ): void;
}

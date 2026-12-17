import type {
  IAutoMovieHumanSkinAppearance,
  IAutoMovieMeshPhysicalVertices,
} from "@automovie/interface";

/**
 * The rest skin and authored fields seeded marks are drawn on.
 *
 * Every array is read during preparation only; the prepared marks keep their
 * own copies, so writing posed positions into a shared buffer afterwards
 * cannot move or regenerate a mark.
 */
export interface IHumanSkinMarksInput {
  /** Flat rest vertex positions `[x,y,z,...]` of the body mesh, metres. */
  positions: number[];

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

  /**
   * Freckle exposure per vertex in `[0, 1]`: one where freckling is strongest
   * (face, shoulders, upper chest and back), a fraction on less exposed skin
   * and zero where no freckle may centre. Interpolated linearly over each
   * triangle. Read only when freckles are requested.
   */
  freckleWeights: ArrayLike<number>;

  /**
   * Mole eligibility per vertex in `[0, 1]`: zero on palms, soles, lips and
   * every lining, so no mole centres there. Interpolated linearly over each
   * triangle. Read only when moles are requested.
   */
  moleWeights: ArrayLike<number>;

  /**
   * Inflamed spot density per vertex relative to the authored one, in `[0, 1]`.
   * Interpolated linearly over each triangle. Read only when acne is requested.
   */
  acneWeights: ArrayLike<number>;

  /** The authored seed and mark fields. */
  appearance: Pick<IAutoMovieHumanSkinAppearance, "seed" | "freckles" | "moles" | "acne">;

  /**
   * Radius of the disc each coverage sample averages on the rest surface,
   * millimetres: the footprint of one texel of the image the marks are drawn
   * into. Zero samples single points. An array gives one radius per triangle, for
   * an image whose charts differ in scale.
   */
  filterRadiusMm: number | ArrayLike<number>;
}

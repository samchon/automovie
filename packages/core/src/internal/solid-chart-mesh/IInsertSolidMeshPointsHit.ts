import type { AutoMovieVector2Tuple } from "@automovie/interface";

/*
 * A containing triangle and its occurrence in the inserted point's own cover.
 */
export interface IInsertSolidMeshPointsHit {
  /*
   * Triangle index before this insertion.
   */
  index: number;

  /*
   * The point's sheet in the triangle's stored cover: integer periods the
   * stored cover adds to the point.
   */
  lift: number;

  /*
   * Three exact edge signs of the point's stored coordinates against `chart`.
   */
  signs: [number, number, number];

  /*
   * The triangle's corners in the point's cover: each stored phase plus its
   * lift less `lift`, in periods.
   */
  chart: Readonly<AutoMovieVector2Tuple>[];
}

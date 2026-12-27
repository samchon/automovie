import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * The hollow of the nape behind the atlas, as a share of the neck's mean radius. ESTIMATE: 1.0 on an
 * average woman and 0.8 on an average man, where a surface survey puts the nape point on their heads,
 * 0.82 of the way from the glabella to the opisthocranion and 0.41 of the head's length below it.
 *
 * @reference Robbins (1983), UMTRI-83-53-2 table 9.
 */
const HOLLOW: number = 0.9;

/**
 * How far a tape round the neck can lean forward, in degrees from level, before it leaves the nape over its hollow and runs round the skull.
 *
 * @param point Point of the throat through which the neck is taped, in millimetres.
 * @param atlas Middle of the atlas.
 * @param neckCircumference Girth of the neck, in millimetres.
 */
export function leanHumanNeckTape(
  point: AutoMovieVector3Tuple,
  atlas: AutoMovieVector3Tuple,
  neckCircumference: number,
): number {
  const [, height, ahead]: AutoMovieVector3Tuple = leanHumanNeckTape.hollow(
    atlas,
    neckCircumference,
  );
  return AutoMovieGeometryMath.atan2(height - point[1], point[2] - ahead) * 180 /
    Math.PI;
}

export namespace leanHumanNeckTape {
  /** The skin of the nape in its hollow behind the atlas. */
  export const hollow = (
    [side, height, ahead]: AutoMovieVector3Tuple,
    neckCircumference: number,
  ): AutoMovieVector3Tuple =>
    [side, height, ahead - HOLLOW * neckCircumference / (2 * Math.PI)];
}

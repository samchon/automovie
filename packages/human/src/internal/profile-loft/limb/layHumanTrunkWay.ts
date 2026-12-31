import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Lay the points between which the places of the trunk's form are counted.
 *
 * The skin of the back bends far less than the spine under it, and the front follows
 * the ribs and the belly. So the skin runs round the straight way from the hips to
 * the neck, and its form states what stands out from it. The lowest piece of the way
 * stands upright, so the sections of the hip lie level, as its tapes do.
 *
 * @param hips Middle of the hip joints.
 * @param neck The neck's joint with the trunk.
 * @returns The height of the hips, the two points between, and the neck.
 */
export function layHumanTrunkWay(
  hips: AutoMovieVector3Tuple, neck: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple[] {
  const [first, second]: AutoMovieVector3Tuple[] = BETWEEN.map((share) =>
    AutoMovieGeometrySolidVector.combine([
      [1 - share, hips],
      [share, neck],
    ]),
  );
  return [[first![0], hips[1], first![2]], first!, second!, neck];
}

/** Where the places 1 and 2 lie on the way. Own: on the woman to whom the form was fitted. */
const BETWEEN: readonly number[] = [0.25765, 0.64886];

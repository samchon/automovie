import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Lay the points between which the places of the trunk's form are counted.
 *
 * The skin of the back bends far less than the spine under it, and the front follows
 * the ribs and the belly. So the skin runs round the straight way from the hips to
 * the neck, and its form states what stands out from it.
 *
 * @param hips Middle of the hip joints.
 * @param neck The neck's joint with the trunk.
 * @returns The hips, the two points between, and the neck.
 */
export function layHumanTrunkWay(
  hips: AutoMovieVector3Tuple, neck: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple[] {
  return [0, ...BETWEEN, 1].map((share) => V.combine([[1 - share, hips], [share, neck]]));
}

/** Where the places 1 and 2 lie on the way. Own: on the woman to whom the form was fitted. */
const BETWEEN: readonly number[] = [0.25765, 0.64886];

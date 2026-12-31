import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanChinFloor } from "../profile-loft/face/IHumanChinFloor";

/**
 * Point of the throat through which the girth of the neck is taped.
 *
 * It lies between two landmarks: the corner in which the throat turns into the floor under the chin, and the point at which the ring of
 * the neck's base, over cervicale and both side neck points, meets the throat. The neck widens all the way down between them, so the tape
 * of another height is that of another girth. A chin that hangs down to that ring leaves the corner alone.
 *
 * @param floor Floor under the person's chin.
 * @param throat Two points of the straight throat, in millimetres. The first is suprasternale.
 * @param base Cervicale, and the middle between both side neck points.
 */
export function placeHumanNeckTape(
  { way, end }: Pick<IHumanChinFloor, "way" | "end">, [notch, point]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple],
  [nape, middle]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple],
): AutoMovieVector3Tuple {
  const delta: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(point, notch);
  const length: number = AutoMovieGeometrySolidVector.norm(delta);
  if (length === 0) return end;
  const throat: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(delta, 1 / length);
  const off: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(end, notch);
  // Parallel lines leave only the stipulated shortest floor. No extension may pass below the notch.
  const cross: number = way[1] * delta[2] - way[2] * delta[1];
  const past: number = cross === 0
    ? 0
    : Math.max(0, (off[2] * delta[1] - off[1] * delta[2]) / cross);
  const corner: AutoMovieVector3Tuple = way[1] * past < -off[1]
    ? end
    : AutoMovieGeometrySolidVector.add(end, AutoMovieGeometrySolidVector.scale(way, past));
  const [, up, ahead]: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(middle, nape);
  const normal: AutoMovieVector3Tuple = [0, ahead, -up];
  const from: number = AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.sub(nape, notch));
  const along: number = AutoMovieGeometrySolidVector.dot(normal, delta);
  // Only a crossing of the throat between the notch and the chin leaves any neck to descend.
  // In particular a parallel base or a coincident pair of landmarks cannot bound that span.
  const height: number = AutoMovieGeometrySolidVector.dot(throat, AutoMovieGeometrySolidVector.sub(corner, notch));
  if (from > 0 && along > 0 && from * length < height * along) {
    const ring: number = from * length / along;
    return AutoMovieGeometrySolidVector.add(corner, AutoMovieGeometrySolidVector.scale(throat, -DOWN * (height - ring)));
  }
  return corner;
}

/**
 * ESTIMATE. The former drop of one tenth of the neck radius gives shares 0.29 and 0.35 on
 * the female and male means and 0.16 on a high chin. No fixed drop fits a chin below the ring.
 * The survey specifies the infrathyroid landmark and plane, not this approximation to the landmark.
 * @reference Hotzman et al. 2011, ANSUR II Measurer's Handbook, sections 6.4.63–64.
 */
const DOWN: number = 0.3;

import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanChinFloor } from "../profile-loft/face/IHumanChinFloor";

/** ESTIMATE: the neck is taped this far under the end of the throat, where the round of the floor under the chin has run out, in radii of the neck. */
const UNDER: number = 0.1;

/**
 * Point of the throat through which the girth of the neck is taped: just under the round in which the throat turns into the floor under the
 * chin. The neck widens all the way down from there, so the tape of another height is that of another girth.
 *
 * @param floor Floor under the person's chin.
 * @param throat Two points of the straight throat, in millimetres. The first is suprasternale.
 * @param neckCircumference Girth of the neck, in millimetres.
 */
export function placeHumanNeckTape(
  { way, end }: Pick<IHumanChinFloor, "way" | "end">, [notch, point]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple], neckCircumference: number,
): AutoMovieVector3Tuple {
  const throat: AutoMovieVector3Tuple = V.unit(V.sub(point, notch))!;
  const off: AutoMovieVector3Tuple = V.sub(end, notch);
  // Where the throat meets the floor, but not before the end of the shortest one.
  const past: number = Math.max(0, (off[2] * throat[1] - off[1] * throat[2]) / (way[1] * throat[2] - way[2] * throat[1]));
  return V.combine([[1, end], [past, way], [-UNDER * neckCircumference / (2 * Math.PI), throat]]);
}

import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClosurePair } from "./IClosurePair";
import type * as Closures from "./contracts";

/**
 * Bound the spherical button's swept section in the moving aperture plane.
 *
 * Sum oriented triangle areas for the current normal. At a signed height
 * h from the plane, the section radius is sqrt(r² - h²) and its centre
 * has travelled |h| tan(theta) from the crossing point in the plane.
 * Cauchy-Schwarz bounds their sum by r / |cos(theta)|, the semimajor
 * axis of the swept ellipse. Adding the crossing offset is conservative
 * when the offset and the major axis point in different directions.
 */
export function buttonPassage(
  pair: IClosurePair,
  point: (particle: number) => IAutoMovieVector3,
  centre: IAutoMovieVector3,
  command: Closures.IButton,
  radius: number,
): "contact" | "passage" | null {
  if (!(Number.isFinite(command.aperture) &&
    command.aperture >= radius))
    return "passage";
  let sum: IAutoMovieVector3 = V.create(0, 0, 0);
  for (const [i, j] of pair.fan)
    sum =
      V.add(sum, V.cross(V.subtract(point(i), centre), V.subtract(point(j), centre)));
  const area: number = V.length(sum);
  if (!(area > 0 && Number.isFinite(area))) return "passage";
  const normal: IAutoMovieVector3 = V.normalize(sum);
  // The shank is attached to the left facing. Its spherical head starts
  // tangent to the fabric on the side opposite the stroke destination.
  const head: IAutoMovieVector3 = V.addScaled(
    point(pair.left),
    normal,
    command.close ? -radius : radius,
  );
  if (!(V.distance(command.grip, head) <= Film.FILM_SLIP &&
        V.distance(command.brace, centre) <= Film.FILM_SLIP))
    return "contact";
  const start: IAutoMovieVector3 = V.subtract(command.grip, centre);
  const end: IAutoMovieVector3 = V.subtract(command.end, centre);
  const a: number = V.dot(start, normal);
  const b: number = V.dot(end, normal);
  if (
    !(Number.isFinite(b - a) &&
    (command.close ? a <= -radius && b >= radius : a >= radius && b <= -radius))
  )
    return "passage";
  const delta: IAutoMovieVector3 = V.subtract(end, start);
  const crossing: IAutoMovieVector3 = V.addScaled(start, delta, -a / (b - a));
  const major: number = radius * (V.length(delta) / Math.abs(b - a));
  return V.length(crossing) + major <= command.aperture ? null : "passage";
}

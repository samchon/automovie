import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

/**
 * The chord between neutral and posed lower incisor midpoints, millimetres.
 *
 * It holds at any angle, also at one that the jaw does not reach.
 */
export function humanJawOpening(
  jaw: IAutoMovieHumanPreparedSkinJaw,
  flexion: number,
): number {
  if (flexion === jaw.flexionLimit) return jaw.travel;
  return 2 * jaw.reach * AutoMovieGeometryMath.sin((flexion * Math.PI) / 360);
}

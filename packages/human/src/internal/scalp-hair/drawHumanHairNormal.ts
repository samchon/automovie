import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanHairRandom } from "./IHumanHairRandom";

/** Standard normal draw by Box and Muller. */
export function drawHumanHairNormal(random: IHumanHairRandom): number {
  return Math.sqrt(-2 * AutoMovieGeometryMath.log(1 - random.next())) *
    AutoMovieGeometryMath.cos(2 * Math.PI * random.next());
}

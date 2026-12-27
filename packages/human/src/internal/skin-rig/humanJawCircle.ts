import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

/**
 * State how the edges of the incisors turn about the jaw's axis.
 *
 * What parts the two edges along the axis stays the same at every opening.
 *
 * @param lower From the joint to the middle of the lower central edges, millimetres,
 *   +X forward, +Y up and +Z right.
 * @param upper From the joint to the middle of the upper ones.
 * @returns The numbers of the cosine rule that `humanJawFlexion` reads.
 */
export function humanJawCircle(
  [a, b, l]: AutoMovieVector3Tuple,
  [c, d, u]: AutoMovieVector3Tuple,
): Pick<IAutoMovieHumanPreparedSkinJaw, "phase" | "minimumDistance" | "diameter" | "reach"> {
  const reach: number = AutoMovieGeometryMath.hypot(a, b);
  const radius: number = AutoMovieGeometryMath.hypot(c, d);
  return {
    reach,
    phase: AutoMovieGeometryMath.atan2(b * c - a * d, a * c + b * d),
    minimumDistance: AutoMovieGeometryMath.hypot(reach - radius, l - u),
    diameter: 2 * Math.sqrt(reach * radius),
  };
}

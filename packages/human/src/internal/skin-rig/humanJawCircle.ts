import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

/**
 * Project the incisal arms onto the plane perpendicular to the hinge.
 * The displacement parallel to the hinge axis contributes to the shortest
 * interedge distance independently of the opening angle.
 *
 * @param axes Orthonormal forward, up and right axes of the registered jaw.
 * @param lower Vector from the pivot to the lower central edge, millimetres.
 * @param upper Vector from the pivot to the upper central edge, millimetres.
 * @returns The circle parameters for the cosine rule in humanJawFlexion.
 */
export function humanJawCircle(
  [x, y, z]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple],
  lower: AutoMovieVector3Tuple,
  upper: AutoMovieVector3Tuple,
): Pick<IAutoMovieHumanPreparedSkinJaw.IInterincisal, "phase" | "minimumDistance" | "diameter" | "reach"> {
  const a: number = V.dot(lower, x);
  const b: number = V.dot(lower, y);
  const c: number = V.dot(upper, x);
  const d: number = V.dot(upper, y);
  const reach: number = Math.hypot(a, b);
  const radius: number = Math.hypot(c, d);
  // Detects arithmetic overflow in the projected incisal lever radii.
  if (
    a <= 0 ||
    c <= 0 ||
    reach === Infinity ||
    radius === Infinity ||
    reach + radius === Infinity
  )
    throw new RangeError("The incisors must lie in front of the jaw axis.");
  return {
    reach,
    phase: Math.atan2(b * c - a * d, a * c + b * d),
    minimumDistance: Math.hypot(reach - radius, V.dot(V.sub(lower, upper), z)),
    diameter: 2 * Math.sqrt(reach * radius),
  };
}

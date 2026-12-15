import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import type { IPreparedTurn } from "./IPreparedTurn";

/** Prepare the angle independently of the axis through the timed endpoints. */
export function prepareTurnAngle(degrees: number): IPreparedTurn {
  // Godot 7c97c297793ce, core/math/quaternion.cpp, Quaternion(axis, angle).
  const half: number = (degrees * AutoMovieCoreQuaternion.DEG2RAD) / 2;
  return { degrees, sine: Math.sin(half), cosine: Math.cos(half) };
}

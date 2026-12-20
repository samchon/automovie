import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The shortest-arc rotation carrying `+y` onto one unit direction. */
export function shortestArcFromUp(
  direction: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const x: number = direction.z;
  const z: number = -direction.x;
  const w: number = 1 + direction.y;
  const length: number = Math.sqrt(x * x + z * z + w * w);
  // Exactly antiparallel: every axis perpendicular to `y` is a shortest arc, so
  // the choice is stated instead of being whichever one a normalization of zero
  // happened to produce.
  if (length === 0) return { x: 1, y: 0, z: 0, w: 0 };
  return { x: x / length, y: 0, z: z / length, w: w / length };
}

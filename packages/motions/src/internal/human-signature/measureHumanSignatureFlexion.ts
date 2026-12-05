import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The angle a distal segment turns from its proximal one at a joint: 0
 * straight, degrees.
 */
export function measureHumanSignatureFlexion(
  proximal: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  distal: IAutoMovieVector3,
): number {
  const a: IAutoMovieVector3 = {
    x: centre.x - proximal.x,
    y: centre.y - proximal.y,
    z: centre.z - proximal.z,
  };
  const b: IAutoMovieVector3 = {
    x: distal.x - centre.x,
    y: distal.y - centre.y,
    z: distal.z - centre.z,
  };
  const c: number =
    (a.x * b.x + a.y * b.y + a.z * b.z) /
    (Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z));
  return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
}

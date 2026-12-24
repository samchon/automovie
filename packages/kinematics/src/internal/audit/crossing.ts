import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

// three.js 7817146 src/math/Ray.js:360-384 and test/unit/src/math/Ray.tests.js:289-308.
// Gravity leaves the horizontal components unchanged. The plane normal has
// no vertical component, so its ray parameter is elapsed film time.
export function crossing(
  origin: Vector,
  velocity: Vector,
  point: Vector,
): number | null {
  const speed = Math.hypot(velocity.x, velocity.z);
  if (!(speed > 0 &&
    Number.isFinite(speed)) || !Number.isFinite(point.y))
    return null;
  const distance = (point.x -
    origin.x) * (velocity.x /
    speed) +
    (point.z -
    origin.z) * (velocity.z /
    speed);
  const elapsed = distance / speed;
  return elapsed > 0 && Number.isFinite(elapsed) ? elapsed : null;
}

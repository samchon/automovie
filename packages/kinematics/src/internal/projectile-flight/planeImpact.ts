import {
  AutoMovieGeometryBinary64Operations as Binary,
  AutoMovieGeometryPolynomialRootsOperations as Roots,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightImpact as Impact,
  IAutoMovieMotionFlightLaunch as Launch,
  IAutoMovieMotionFlightPlane as Plane,
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieProjectileState,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

// pooltool b0d23067, pooltool/physics/utils.py:198-208, tests/physics/test_utils.py:216-217.
// Project on the outward normal in the translating plane frame. Use the first
// approaching root, including an immediate impact but excluding departure.
// Jolt 7f019b73 Jolt/Math/FindRoot.h:12-46, UnitTests/Math/MathTests.cpp:86-132.
export function planeImpact(
  launch: Launch,
  arc: Flight,
  plane: Plane,
  levelGap?: number,
): Impact | null | string {
  const length: number = Math.hypot(plane.normal.x, plane.normal.y, plane.normal.z);
  if (!plane.id.length || !(length > 0 && length <= Number.MAX_VALUE))
    return "The plane needs an id and a nonzero normal.";
  const normal: Vector = { x: plane.normal.x / length, y: plane.normal.y / length, z: plane.normal.z / length };
  const a: number = V.dot(launch.gravity, normal) / 2;
  const b: number = V.dot(V.subtract(launch.velocity, plane.velocity), normal);
  const c: number = levelGap ?? V.dot(V.subtract(launch.origin, plane.point), normal) - launch.radius;
  if (!(Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) <= Number.MAX_VALUE))
    return "The normal projection exceeds the supported range.";
  if (c < 0) return "The sphere already penetrates the plane at launch.";
  if (c === 0 && b === 0 && a <= 0)
    return "A sustained initial contact requires a support law.";
  if (a >= 0 && b >= 0) return null;
  const sign: ReturnType<typeof Binary.binary64SumProductsSign> = Binary.binary64SumProductsSign([[b, b], [-4, a, c]]);
  if (sign === -1) return null;
  const roots: number[] = Roots.quadraticRoots(a, b, c);
  if (!roots.length || (a !== 0 && sign === 1 && roots.length !== 2))
    return "The two intersection roots cannot be resolved.";
  const t: number = a > 0 ? Math.min(...roots) : Math.max(...roots);
  const { start, end } = arc.interval;
  if (!(Math.abs(t) <= Number.MAX_VALUE) || (t === 0 && c > 0))
    return "The impact time is outside the representable range.";
  if (t < 0 || t > end - start) return null;
  const time: number = t === end - start ? end : start + t;
  if (t > 0 && time === start || t < end - start && time === end)
    return "The film clock cannot distinguish the impact from a boundary.";
  const before: IAutoMovieProjectileState = arc.at(time);
  const point: Vector = V.addScaled(before.position, normal, -launch.radius);
  if (!(Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) <= Number.MAX_VALUE))
    return "The contact point exceeds the supported range.";
  return { id: plane.id, time, normal, before, point };
}

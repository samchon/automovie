import {
  AutoMovieGeometryBinary64Operations as Binary,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryPolynomialRootsOperations as Roots,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionPropLaunch,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

// Invert Drake a09e1934 multibody/benchmarks/free_body/free_body.cc:115-128,
// test/multibody_plant_free_body_test.cc:92-117. Let d = v t + g t² / 2.
// With fixed elevation the vertical rise before gravity is range tan(angle).
// With fixed speed, |d - g t² / 2|² = speed² t² is quadratic in t².
export function aimVelocity(
  origin: Vector,
  aim: NonNullable<IAutoMovieMotionPropLaunch["aim"]>,
): Vector | null {
  const delta: Vector = V.subtract(aim.point, origin);
  const g: number = Gravity.STANDARD;
  let duration: number;
  if ("duration" in aim) duration = aim.duration;
  else if (aim.type === "angle") {
    const range: number = Math.hypot(delta.x, delta.z);
    if (range <= 0 || Math.abs(aim.elevation) >= 90 || aim.scattered) return null;
    const rise: number = range * Math.tan(aim.elevation * (Math.PI / 180));
    if (rise <= delta.y) return null;
    duration = Math.sqrt(2 * (rise - delta.y) / g);
  } else {
    const a: number = g * g / 4;
    const b: number = g * delta.y - aim.speed * aim.speed;
    const c: number = V.dot(delta, delta);
    if (aim.speed <= 0 || b >= 0 || Math3.overflowsBinary64(b) || Math3.overflowsBinary64(c)) return null;
    // Jolt 7f019b73 Jolt/Math/FindRoot.h:12-46, UnitTests/Math/MathTests.cpp:86-132.
    const sign: ReturnType<typeof Binary.binary64SumProductsSign> = Binary.binary64SumProductsSign([[b, b], [-4, a, c]]);
    if (sign === -1) return null;
    const roots: number[] = Roots.quadraticRoots(a, b, c);
    if (sign === 1 && roots.length !== 2) return null;
    const times: number[] = roots.filter((time) => time > 0);
    if (!times.length || (c > 0 && times.length !== roots.length)) return null;
    duration = Math.sqrt(aim.arc === "high" ? Math.max(...times) : Math.min(...times));
  }
  if (duration <= 0 || Math3.overflowsBinary64(duration)) return null;
  const x: number = delta.x / duration;
  const y: number = delta.y / duration + g / 2 * duration;
  const z: number = delta.z / duration;
  return !Math3.overflowsBinary64(x) && !Math3.overflowsBinary64(y) && !Math3.overflowsBinary64(z) ? { x, y, z } : null;
}

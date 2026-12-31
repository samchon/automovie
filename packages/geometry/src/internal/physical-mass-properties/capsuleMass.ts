import type { AutoMovieGeometryPhysics } from "../../physics/dynamics/AutoMovieGeometryPhysics";

// Newton f895949fd4a4 newton/_src/geometry/inertia.py:207-236 and
// newton/tests/test_inertia.py:165-206. Rotate the symmetry axis to Y.
/**
 * @reference [Newton](https://github.com/newton-physics/newton): the mass and the
 * inertia of a capsule
 */
export function capsuleMass(
  radius: number,
  halfLength: number,
): AutoMovieGeometryPhysics.ICapsuleMass {
  if (radius <= 0 || halfLength < 0)
    throw new RangeError("Invalid capsule radius or half-length");
  const h: number = 2 * halfLength;
  const rr: number = radius * radius;
  const cylinder: number = Math.PI * rr * h;
  const ball: number = Math.PI * rr * radius * 4 / 3;
  const volume: number = ball + cylinder;
  // The shares of the mass keep the moments representable wherever the volume is.
  const side: number = cylinder / volume;
  const caps: number = ball / volume;
  const radial: number = side * (rr / 4 + h * h / 12) +
    caps * (0.4 * rr + 0.375 * radius * h + h * h / 4);
  const axial: number = (side / 2 + 0.4 * caps) * rr;
  // The volume and the squares of the dimensions can overflow or vanish in binary64.
  if (
    rr === Infinity ||
    volume <= 0 ||
    volume === Infinity ||
    radial <= 0 ||
    radial === Infinity ||
    axial <= 0 ||
    axial === Infinity
  )
    throw new RangeError("Primitive moments out of range");
  return { volume, inertia: { x: radial, y: axial, z: radial } };
}

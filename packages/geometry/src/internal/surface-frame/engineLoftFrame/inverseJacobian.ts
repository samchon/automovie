import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { rotationJacobianInverseCoefficient } from "../../rotation/rotationJacobianInverseCoefficient";

/**
 * Apply the rotation exponential's inverse right Jacobian at `p` to `x`:
 * `x + (p x x) / 2 + c p x (p x x)`.
 */
export function inverseJacobian(
  p: readonly [number, number, number],
  x: readonly [number, number, number],
): [number, number, number] {
  const c: number = rotationJacobianInverseCoefficient(
    Math.hypot(p[0], p[1], p[2]),
  );
  const px: [number, number, number] = AutoMovieGeometrySolidVector.cross(p, x);
  const ppx: [number, number, number] = AutoMovieGeometrySolidVector.cross(
    p,
    px,
  );
  return [0, 1, 2].map(
    (k: number): number => x[k]! + px[k]! / 2 + c * ppx[k]!,
  ) as [number, number, number];
}

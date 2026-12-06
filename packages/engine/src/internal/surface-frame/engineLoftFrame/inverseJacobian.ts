import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";

/**
 * Apply the rotation exponential's inverse right Jacobian at `p` to `x`.
 *
 * `x + (p x x) / 2 + c p x (p x x)`, `c = 1/a^2 - (1 + cos a) / (2 a sin a)`.
 */
export function inverseJacobian(
  p: readonly [number, number, number],
  x: readonly [number, number, number],
): [number, number, number] {
  const angle: number = Math.hypot(p[0], p[1], p[2]);
  const c: number =
    angle < 1e-4
      ? 1 / 12 + angle ** 2 / 720
      : 1 / angle ** 2 -
        (1 + Math.cos(angle)) / (2 * angle * Math.sin(angle));
  const px: [number, number, number] = AutoMovieEngineSolidVector.cross(p, x);
  const ppx: [number, number, number] = AutoMovieEngineSolidVector.cross(p, px);
  return [0, 1, 2].map(
    (k: number): number => x[k]! + px[k]! / 2 + c * ppx[k]!,
  ) as [number, number, number];
}

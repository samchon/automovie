import { quadraticRoots } from "../polynomial-roots/quadraticRoots";

/**
 * The least `t` in (0, span] where `a t^2 + b t + c` reaches zero while
 * falling (the ball approaching the plane); Infinity where there is none.
 */
export function firstApproach(
  a: number,
  b: number,
  c: number,
  span: number,
): number {
  let least: number = Infinity;
  for (const t of quadraticRoots(a, b, c))
    if (t > 1e-12 && t <= span && 2 * a * t + b < 0 && t < least) least = t;
  return least;
}

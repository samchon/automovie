/**
 * Quintic step from 0 to 1 over the unit interval, whose first and second
 * derivatives vanish at both ends (Perlin 2002, Improving Noise). The caller
 * owns any clipping.
 */
export function smootherstep(u: number): number {
  return u * u * u * (10 - 15 * u + 6 * u * u);
}

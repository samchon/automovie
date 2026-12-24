import { smootherstep } from "./smootherstep";

/**
 * The quintic step held at 0 before the unit interval and at 1 after it.
 *
 * Above one half it reads `1 - s(1 - u)`, so rounding never carries it past 1
 * just before the end.
 */
export function smootherstepClamped(u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return u > 0.5 ? 1 - smootherstep(1 - u) : smootherstep(u);
}

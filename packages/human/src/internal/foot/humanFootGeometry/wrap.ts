import { TWO_PI } from "./TWO_PI";

export function wrap(t: number): number {
  return ((t % TWO_PI) + TWO_PI) % TWO_PI;
}

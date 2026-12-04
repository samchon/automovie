import { MINIMUM_RADIUS } from "./MINIMUM_RADIUS";

export function girth(radius: number, scale: number): number {
  return Math.max(radius, MINIMUM_RADIUS) * scale;
}

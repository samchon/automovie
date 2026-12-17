import { DRAWING_ROUNDING_FACTOR } from "./DRAWING_ROUNDING_FACTOR";

export function roundDrawingScalar(value: number): number {
  const rounded: number = Math.round(value * DRAWING_ROUNDING_FACTOR) /
    DRAWING_ROUNDING_FACTOR;
  return Object.is(rounded, -0) ? 0 : rounded;
}

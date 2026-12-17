import { humanNativeScaleProfileSmooth } from "./humanNativeScaleProfileSmooth";

/**
 * The quintic share and its first and second station derivatives over a span of `length` mm; both derivatives vanish outside (0, 1).
 */
export function humanNativeScaleProfileWeight(
  t: number,
  length: number,
): [number, number, number] {
  if (t <= 0) return [0, 0, 0];
  if (t >= 1) return [1, 0, 0];
  return [
    humanNativeScaleProfileSmooth(t),
    (30 * t * t * (1 - t) ** 2) / length,
    (60 * t * (1 - t) * (1 - 2 * t)) / length ** 2,
  ];
}

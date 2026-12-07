/**
 * The inverse of srgbChannelToLinear, with the exact `1 / 2.4` exponent
 * rather than the truncated one three.js encodes with.
 */
export function linearChannelToSrgb(component: number): number {
  return component <= 0.0031308
    ? component * 12.92
    : 1.055 * Math.pow(component, 1 / 2.4) - 0.055;
}

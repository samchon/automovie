/** A linear shade as one sRGB byte. */
export function encodeHumanHairShade(value: number): number {
  const v: number = Math.max(0, Math.min(1, value));
  return Math.round(
    255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.exp(Math.log(v) / 2.4) - 0.055),
  );
}

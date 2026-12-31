import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Convert positive optical depth and the three edge fades to the atlas byte.
 *
 * Below the cap, z <= log(255) plus rounding, so rounding DEPTH*z changes
 * the exponent by < 1e-15. Above it both paths saturate. In the original
 * expression the two subtractions and exp perturb transmission by < 2e-15
 * absolute, even allowing four ulps per elementary function. Clipping cannot
 * increase it and the derivative of x^DEPTH on [0,1] is at most DEPTH.
 * Thus the two powers differ by < 1e-14. MOST*tanh((1-x)/MOST) has slope
 * at most one in magnitude, all fades are in [0,1] and the grain magnitude
 * is at most (1 + 0.85 + 0.46)/2. The final slope is < 2 before scaling.
 * With arithmetic rounding the discrepancy is < 1e-10 byte. Re-evaluate
 * the original expression within 1e-8 of a boundary, including exact ties.
 */
export function humanHairOpacityByte(
  z: number, inside: number, entered: number, left: number, grain: number,
): number {
  const transmission: number = Math.max(LEAST, AutoMovieGeometryMath.exp(-DEPTH * z));
  const byte: number = scale(transmission, inside, entered, left, grain);
  if (Math.abs(byte - Math.floor(byte) - 0.5) > 1e-8) return Math.round(byte);
  const cover: number = Math.min(254 / 255, 1 - AutoMovieGeometryMath.exp(-z));
  return Math.round(scale(AutoMovieGeometryMath.pow(1 - cover, DEPTH), inside, entered, left, grain));
}

function scale(
  transmission: number, inside: number, entered: number, left: number, grain: number,
): number {
  const thinned: number = AutoMovieGeometryMath.exp(-2 * ((1 - transmission) / MOST));
  const opacity: number = MOST * (1 - thinned) / (1 + thinned);
  const shown: number = opacity * inside * entered * left;
  return 255 * Math.max(0, shown + 0.71 * shown * (1 - shown) * grain);
}

/** Greatest opacity of one strip. */
const MOST: number = 0.62;

/** Optical depth of a strip over its coverage at a full cut. */
const DEPTH: number = 0.55 + 0.83;

const LEAST: number = AutoMovieGeometryMath.pow(1 - 254 / 255, DEPTH);

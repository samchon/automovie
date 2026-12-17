import { powBinary64 } from "../binary64/binary64Operations";
import { MIN_NORMAL } from "./MIN_NORMAL";
import { binaryExponent } from "./binaryExponent";

/**
 * Prepare the full buoyant weight and its deferred binary scale.
 *
 * @see https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html
 * Goldberg (1991), over/underflow counting. Carry exponents separately
 * when a partial product leaves the normal range.
 */
export function prepareBuoyantWeight(
  density: number,
  volume: number,
  gravity: number,
): number | [coefficient: number, scale: number] {
  const mass: number = density * volume;
  const weight: number = mass * gravity;
  const magnitude: number = Math.abs(weight);
  if (
    mass >= MIN_NORMAL &&
    magnitude >= MIN_NORMAL &&
    magnitude <= Number.MAX_VALUE
  )
    return weight;
  // An infinite factor has no binary exponent to carry.
  if (Math.max(density, volume, Math.abs(gravity)) === Infinity) return weight;
  if (gravity === 0) return gravity;

  const densityExponent: number = binaryExponent(density);
  const volumeExponent: number = binaryExponent(volume);
  const gravityExponent: number = binaryExponent(Math.abs(gravity));
  const exponent: number = densityExponent + volumeExponent + gravityExponent;
  const significand: number =
    (density / powBinary64(2, densityExponent)) *
    (volume / powBinary64(2, volumeExponent)) *
    (gravity / powBinary64(2, gravityExponent));
  const scaleExponent: number = Math.min(1023, Math.max(-1022, exponent));
  const scale: number = powBinary64(2, scaleExponent);
  const coefficient: number = significand *
    powBinary64(2, exponent - scaleExponent);
  const fullWeight: number = coefficient * scale;
  const fullMagnitude: number = Math.abs(fullWeight);
  return fullMagnitude >= MIN_NORMAL && fullMagnitude <= Number.MAX_VALUE
    ? fullWeight
    : [coefficient, scale];
}

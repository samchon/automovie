import {
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";

/** Round kg * volume / sourceVolume once, even when the density alone overflows. */
export function massAtMeasuredDensity(
  kg: number,
  volume: number,
  sourceVolume: number,
): number {
  const ratio = divideMotionKeyFractions(toMotionKeyFraction(volume), toMotionKeyFraction(sourceVolume));
  return roundMotionKeyFraction(multiplyMotionKeyFractions(toMotionKeyFraction(kg), ratio));
}

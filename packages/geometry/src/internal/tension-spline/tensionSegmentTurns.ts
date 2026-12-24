import { expBinary64 } from "../binary64/binary64Operations/expBinary64";
import { logBinary64 } from "../binary64/binary64Operations/logBinary64";
import { sinhBinary64 } from "../binary64/binary64Operations/sinhBinary64";
import { interiorQuadraticRoots } from "../polynomial-roots/interiorQuadraticRoots";
import { TENSION_CUBIC_BELOW } from "./TENSION_CUBIC_BELOW";

/**
 * Where a segment has its highest and lowest points between its two knots, as shares of its width.
 *
 * There the slope is zero. The slope of a cubic is a quadratic in the share, and that of a segment
 * under tension is one in the exponential of it, so a segment has two such points at most.
 *
 * @param h Width of the segment.
 * @param rise Value at its end less that at its start.
 * @param m0 Second derivative at its start.
 * @param m1 Second derivative at its end.
 */
export function tensionSegmentTurns(
  h: number,
  rise: number,
  m0: number,
  m1: number,
  tension: number,
): number[] {
  if (tension < TENSION_CUBIC_BELOW) {
    const scale: number = (h * h) / 6;
    return interiorQuadraticRoots(
      3 * scale * (m1 - m0),
      6 * scale * m0,
      rise - scale * (2 * m0 + m1),
    );
  }
  const scale: number = (h * h) / (tension * tension);
  // The unknown is the exponential of minus the tension times the share left to the end.
  const least: number = expBinary64(-tension);
  const middle: number = (2 *
    (rise -
    scale * (m1 -
    m0)) *
    sinhBinary64(tension) *
    least) /
    (scale *
    tension);
  return interiorQuadraticRoots(m1 - m0 * least, middle, least * (m1 * least - m0))
    .map((share) => 1 + logBinary64(share) / tension)
    .filter((t) => t > 0);
}

/** Default lip-contact ramp ceiling in metres (`1.5 mm`). */
const DEFAULT_LIP_CONTACT_GAP_M: number = 0.0015;

/**
 * Evaluate the C1 flat-top cosine ramp `0.5 * (1 - cos(pi * clamp(d / g, 0, 1)))`.
 *
 * Source: `google/GNM@786bc242b0c3` (Apache-2.0), `math.py:306-309`.
 */
export function evaluateHumanLipCosineRamp(
  signedGapM: number,
  gapSizeM: number = DEFAULT_LIP_CONTACT_GAP_M,
): number {
  if (signedGapM <= 0) return 0;
  if (signedGapM >= gapSizeM) return 1;
  const t: number = signedGapM / gapSizeM;
  return 0.5 * (1 - Math.cos(Math.PI * t));
}

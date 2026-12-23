import type { IRoomToneBand } from "./IRoomToneBand";
import type { IRoomToneSlope } from "./IRoomToneSlope";

/**
 * Samples after which the slowest pole of the filters has fallen to a millionth
 * (−120 dB): ln(1e−6) / ln(r) for the largest pole radius r. A band's poles are
 * a conjugate pair of radius √a2; a slope's pole is real, at −a1.
 */
export function roomToneRunIn(
  slope: readonly IRoomToneSlope[],
  bands: readonly IRoomToneBand[],
): number {
  const radius: number = Math.max(
    ...slope.map((section: IRoomToneSlope): number => Math.abs(section.a1)),
    ...bands.map((band: IRoomToneBand): number => Math.sqrt(band.a2)),
  );
  return Math.ceil(Math.log(1e-6) / Math.log(radius));
}

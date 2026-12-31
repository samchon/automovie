import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { integrateSpectralVariance } from "./integrateSpectralVariance";

/**
 * Measure the amplitude of the one wave that carries a band's variance.
 *
 * A band wider than a factor of two is cut at every doubling of its low end. A
 * spectrum changes with the ratio of wavenumbers, so each part then has the
 * nodes to follow it, however few waves share the whole spectrum. The parts add
 * as squares, because the squared amplitude is twice the variance.
 *
 * @param density The variance density at a wavenumber.
 * @param low The low end, positive.
 * @param high The high end, not below `low`.
 */
export function measureBandAmplitude(
  density: (wavenumber: number) => number,
  low: number,
  high: number,
): number {
  let from: number = low;
  let amplitude: number = 0;
  while (2 * from < high) {
    amplitude = hypotBinary64(
      amplitude,
      integrateSpectralVariance(density, from, 2 * from, "amplitude"),
    );
    from *= 2;
  }
  const last: number = integrateSpectralVariance(density, from, high, "amplitude");
  return from === low ? last : hypotBinary64(amplitude, last);
}

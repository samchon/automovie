/**
 * Fair a uniform periodic sequence around `S^1` using a normalized circular
 * Gaussian convolution kernel truncated at `3 * sigmaRad`.
 *
 * Mathematical basis (`Derived`):
 * - For `N` uniform samples at phases `2 pi j / N`, circular weights
 *   `w_d = exp(-0.5 * ((2 pi d / N) / sigmaRad)^2)` for `|d| <= ceil(3 sigmaRad N / (2 pi))`
 *   are symmetric (`w_{-d} = w_d`) and normalized (`sum w_d = 1`), preserving
 *   constant sequences and sample mean exactly while attenuating high-frequency
 *   angular oscillation (discrete Parseval energy is non-increasing).
 * - When `sigmaRad === 0`, returns a shallow copy of `raw`.
 *
 * @param raw Uniform periodic sample values around `[0, 2 pi)`.
 * @param sigmaRad Non-negative Gaussian standard deviation in radians.
 * @returns Faired periodic sample array of the same length.
 */
export function fairHumanPeriodicStations(
  raw: readonly number[],
  sigmaRad: number,
): number[] {
  if (raw.length === 0)
    throw new Error("periodic fairing requires at least one sample");
  if (sigmaRad < 0)
    throw new Error("periodic fairing sigmaRad must be non-negative");
  if (sigmaRad === 0) return [...raw];

  const count: number = raw.length;
  const reach: number = Math.ceil((3 * sigmaRad * count) / (2 * Math.PI));
  return raw.map((_: number, j: number): number => {
    let sum: number = 0;
    let total: number = 0;
    for (let d: number = -reach; d <= reach; ++d) {
      const weight: number = Math.exp(
        -(((2 * Math.PI * d) / count / sigmaRad) ** 2) / 2,
      );
      const index: number = (((j + d) % count) + count) % count;
      sum += weight * raw[index]!;
      total += weight;
    }
    return sum / total;
  });
}

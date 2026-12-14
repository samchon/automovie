import { GAUSS_LEGENDRE_8_NODES } from "../numeric-integration/GAUSS_LEGENDRE_8_NODES";
import { GAUSS_LEGENDRE_8_WEIGHTS } from "../numeric-integration/GAUSS_LEGENDRE_8_WEIGHTS";

// The density's integral over a band, by the eight-point Gauss-Legendre rule.
export function integrateSpectralVariance(
  density: (wavenumber: number) => number,
  low: number,
  high: number,
): number {
  const half: number = (high - low) / 2;
  let sum: number = 0;
  for (let k: number = 0; k < GAUSS_LEGENDRE_8_NODES.length; ++k)
    sum +=
      GAUSS_LEGENDRE_8_WEIGHTS[k]! *
      density((low + high) / 2 + half * GAUSS_LEGENDRE_8_NODES[k]!);
  return sum * half;
}

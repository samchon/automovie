import { GAUSS_LEGENDRE_8 } from "../numeric-integration/GAUSS_LEGENDRE_8";

// The density's integral over a band, by the eight-point Gauss-Legendre rule.
export function integrateSpectralVariance(
  density: (wavenumber: number) => number,
  low: number,
  high: number,
): number {
  const half: number = (high - low) / 2;
  const { nodes, weights } = GAUSS_LEGENDRE_8;
  let sum: number = 0;
  for (let k: number = 0; k < nodes.length; ++k)
    sum +=
      weights[k]! *
      density((low + high) / 2 + half * nodes[k]!);
  return sum * half;
}

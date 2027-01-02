import { roundDyadicQuotient } from "../binary64Operations/roundDyadicQuotient";

/** Round a signed dyadic coordinate once. */
export function roundSeparationCoordinate(value: bigint, exponent: number): number {
  const magnitude = roundDyadicQuotient(
    { significand: value < 0n ? -value : value, exponent },
    { significand: 1n, exponent: 0 },
  );
  return value < 0n ? -magnitude : magnitude;
}

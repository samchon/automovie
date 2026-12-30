import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";

/** Round a signed coordinate once, after combining the local offset and the frame. */
export function roundSeparationCoordinate(value: bigint, exponent: number): number {
  const magnitude = roundDyadicQuotient(
    { significand: value < 0n ? -value : value, exponent },
    { significand: 1n, exponent: 0 },
  );
  return value < 0n ? -magnitude : magnitude;
}

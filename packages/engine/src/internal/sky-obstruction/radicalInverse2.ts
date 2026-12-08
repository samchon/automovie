/*
 * Reverse the unsigned 32-bit index into base-two fractional digits for the
 * hemisphere's deterministic angle. At most 32 iterations use constant storage;
 * the sampler reaches no wrapped index before exhausting JavaScript's array
 * length and retains no cross-call state.
 */
export function radicalInverse2(index: number): number {
  let bits: number = index >>> 0;
  let result: number = 0;
  let fraction: number = 0.5;
  while (bits > 0) {
    result += (bits & 1) * fraction;
    bits >>>= 1;
    fraction *= 0.5;
  }
  return result;
}

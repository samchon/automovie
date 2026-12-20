import { trim } from "./trim";

/** Keep the positive scaling of a Sturm step, writing the quotient only on demand. */
export function pseudoRemainder(
  a: readonly bigint[],
  b: readonly bigint[],
  quotient?: bigint[],
): bigint[] {
  const remainder: bigint[] = [...a];
  const leading: bigint = b.at(-1)!;
  const magnitude: bigint = leading < 0n ? -leading : leading;
  while (remainder.length >= b.length) {
    const offset: number = remainder.length - b.length;
    const top: bigint = remainder.pop()!;
    const factor: bigint = leading < 0n ? -top : top;
    if (quotient !== undefined) {
      for (let i: number = offset + 1; i < quotient.length; ++i)
        quotient[i] = quotient[i]! * magnitude;
      quotient[offset] = factor;
    }
    // The leading term cancels exactly. Lower unaligned terms only scale.
    for (let i: number = 0; i < offset; ++i)
      remainder[i] = remainder[i]! * magnitude;
    for (let i: number = offset; i < remainder.length; ++i)
      remainder[i] = remainder[i]! * magnitude - factor * b[i - offset]!;
    trim(remainder);
  }
  return remainder;
}

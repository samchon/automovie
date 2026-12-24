/** A 64-bit box value as a number, refusing one beyond the safe integers. */
export function toSafeMp4Number(value: bigint): number {
  if (
    value > BigInt(Number.MAX_SAFE_INTEGER) ||
    value < BigInt(Number.MIN_SAFE_INTEGER)
  )
    throw new Error("a box value exceeds the safe integers");
  return Number(value);
}

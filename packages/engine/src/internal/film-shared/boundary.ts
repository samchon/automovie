export function boundary(frame: number, step: number): number | null {
  if (!Number.isSafeInteger(frame) || frame < 0) return null;
  if (!Number.isSafeInteger(step) || step <= 0) return null;

  const tick: bigint = BigInt(frame) * BigInt(step);
  return tick <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(tick) : null;
}

import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

export function ticksPerFrame(
  timeBase: IAutoMovieDeliveryContentAudit.Ratio,
  frameRate: IAutoMovieDeliveryContentAudit.Ratio,
): number | null {
  const numerator: bigint = BigInt(timeBase[1]) * BigInt(frameRate[1]);
  const denominator: bigint = BigInt(timeBase[0]) * BigInt(frameRate[0]);
  if (numerator % denominator !== 0n) return null;
  const step: bigint = numerator / denominator;
  return step <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(step) : null;
}

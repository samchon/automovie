/** Round exact half frames up without rounding the product before division. */
export function resampledFrames(frames: number, from: number, to: number): number {
  const rate: bigint = BigInt(from);
  return Number((BigInt(frames) * BigInt(to) + rate / 2n) / rate);
}

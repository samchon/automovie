import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/*
 * Add one value to the Float32 mix, refusing the sum where it leaves the
 * Float32 range: the limiter downstream would otherwise read an infinity.
 */
export function accumulateMixSample(
  pcm: Float32Array<ArrayBufferLike>,
  at: number,
  value: number,
): void {
  pcm[at] += value;
  if (overflowsBinary64(pcm[at]!))
    throw new Error(
      `Production sound generated production mix overflows the Float32 range at index ${at}.`,
    );
}

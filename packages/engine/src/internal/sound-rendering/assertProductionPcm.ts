/*
 * An empty source has nothing to mix or measure.
 */
export function assertProductionPcm(
  samples: Float32Array<ArrayBufferLike>,
  source: string,
): void {
  if (samples.length === 0)
    throw new Error(`Production sound ${source} supplied empty PCM.`);
}

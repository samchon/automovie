export function assertRasterInput(
  pcm: Float32Array,
  width: number,
  height: number,
  source: string,
  channels: number = 2,
): void {
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    !Number.isSafeInteger(width * height * 4)
  )
    throw new Error(
      "Sound evidence raster dimensions must be positive integers with a safe RGBA byte count.",
    );
  if (!Number.isSafeInteger(channels) || channels <= 0)
    throw new Error(`Production ${source} requires a positive whole channel count.`);
  if (pcm.length % channels !== 0)
    throw new Error(`Production ${source} requires interleaved ${channels === 2 ? "stereo" : `${channels}-channel`} PCM.`);
}

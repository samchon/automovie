/*
 * Admit integer raster dimensions and interleaved stereo PCM before evidence
 * drawing.
 */
export function assertProductionSoundRasterInput(
  pcm: Float32Array,
  width: number,
  height: number,
  source: string,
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
  if (pcm.length % 2 !== 0)
    throw new Error(`Production ${source} requires interleaved stereo PCM.`);
}

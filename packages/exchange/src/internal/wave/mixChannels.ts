/** Weigh the channels into outputs, one row of the matrix for each output. */
export function mixChannels(
  channels: readonly Float32Array[],
  matrix: readonly (readonly number[])[],
): Float32Array[] {
  return matrix.map((row: readonly number[]): Float32Array => {
    const output: Float32Array = new Float32Array(channels[0]!.length);
    for (let frame: number = 0; frame < output.length; ++frame) {
      let sum: number = 0;
      for (let channel: number = 0; channel < row.length; ++channel) {
        const weight: number = row[channel]!;
        const sample: number = channels[channel]![frame]!;
        if (Number.isFinite(weight) && Number.isFinite(sample))
          sum += weight * sample;
      }
      const stored: number = Math.fround(sum);
      output[frame] = Number.isFinite(stored) ? stored : 0;
    }
    return output;
  });
}

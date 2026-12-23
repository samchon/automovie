/** Weigh the channels into outputs, one row of the matrix for each output. */
export function mixChannels(
  channels: readonly Float32Array[],
  matrix: readonly (readonly number[])[],
): Float32Array[] {
  return matrix.map((row: readonly number[]): Float32Array => {
    const output: Float32Array = new Float32Array(channels[0]!.length);
    for (let frame: number = 0; frame < output.length; ++frame) {
      let sum: number = 0;
      for (let channel: number = 0; channel < row.length; ++channel)
        sum += row[channel]! * channels[channel]![frame]!;
      output[frame] = sum;
    }
    return output;
  });
}

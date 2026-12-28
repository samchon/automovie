/**
 * Plan the mix before reading the owned, finite channels. Each distinct unit
 * row can take its source buffer. Further copies need independent storage.
 */
export function mixChannels(
  read: (additional: number) => Float32Array[],
  matrix: readonly (readonly number[])[],
): Float32Array[] {
  if (matrix.length === 1 && matrix[0]!.length === 1 && matrix[0]![0] === 1)
    return read(0);
  let additional: number = 0;
  let routed: Set<number> | undefined;
  const rows: IRow[] = matrix.map((row: readonly number[]): IRow => {
    const active: number[] = [];
    for (let index: number = 0; index < row.length; ++index)
      if (row[index] !== 0) active.push(index);
    const first: number = active[0]!;
    if (active.length === 1 && row[first] === 1) {
      if (matrix.length > 1) {
        routed ??= new Set();
        if (routed.has(first)) {
          additional++;
          return (channels) => channels[first]!.slice();
        }
        routed.add(first);
      }
      // Direct routing preserves the sign of zero in the source samples.
      return (channels) => channels[first]!;
    }
    additional++;
    if (active.length === 0)
      return (channels) => new Float32Array(channels[0]!.length);
    return (channels) => {
      const output: Float32Array = new Float32Array(channels[0]!.length);
      for (let frame: number = 0; frame < output.length; ++frame) {
        let sum: number = 0;
        for (const channel of active)
          sum += row[channel]! * channels[channel]![frame]!;
        const stored: number = Math.fround(sum);
        // A large weight can overflow the 32-bit sample.
        output[frame] = Math.abs(stored) < Infinity ? stored : 0;
      }
      return output;
    };
  });
  const channels: Float32Array[] = read(additional);
  return rows.map((row: IRow): Float32Array => row(channels));
}

type IRow = (channels: readonly Float32Array[]) => Float32Array;

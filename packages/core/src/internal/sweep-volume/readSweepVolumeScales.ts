/** Read the scale at the centre of each volume integration step. */
export function readSweepVolumeScales(
  read: (u: number) => number,
  out: Float64Array,
): void {
  for (let i: number = 0; i < out.length; ++i)
    out[i] = read((i + 0.5) / out.length);
}

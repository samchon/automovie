/*
 * BS.1770-5 gating: absolute at −70 LUFS, then relative 10 LU below the
 * loudness of the blocks that passed; null when none passes.
 */
export function gatedLoudness(blocks: readonly number[]): number | null {
  function loudness(energy: number): number {
    return energy <= 0 ? -Infinity : -0.691 + 10 * Math.log10(energy);
  }
  function mean(energies: readonly number[]): number {
    return (
      energies.reduce(
        (sum: number, energy: number): number => sum + energy,
        0,
      ) / energies.length
    );
  }
  const absolute: number[] = blocks.filter(
    (energy: number): boolean => loudness(energy) >= -70,
  );
  if (absolute.length === 0) return null;
  const relative: number = loudness(mean(absolute)) - 10;
  return loudness(
    mean(
      absolute.filter(
        (energy: number): boolean => loudness(energy) >= relative,
      ),
    ),
  );
}

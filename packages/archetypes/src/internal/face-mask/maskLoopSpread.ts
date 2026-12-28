/** Half the shell width at the loop root, as a share of the full width. A cup has an oval rim. */
export function maskLoopSpread(cup: boolean, height: number): number {
  if (!cup) return 0.5;
  const ordinate = 2 * height - 1;
  return 0.5 * Math.sqrt(1 - ordinate * ordinate);
}

/* Find the latest movement begun by this second, with ties going to the last. */
export function latestMotion<Motion extends { start: number }>(
  motions: readonly Motion[],
  seconds: number,
): Motion | undefined {
  const first: Motion | undefined = motions[0];
  if (first === undefined || seconds < first.start) return undefined;
  const last: Motion = motions[motions.length - 1]!;
  if (seconds >= last.start) return last;

  // Narrow the ordered time bracket as in Godot Animation::_find. Keep exact
  // matches in the begun side so a later track at the same second can win.
  let begun: number = 0;
  let ahead: number = motions.length - 1;
  while (ahead - begun > 1) {
    const middle: number = begun + Math.floor((ahead - begun) / 2);
    if (seconds >= motions[middle]!.start) begun = middle;
    else ahead = middle;
  }
  return motions[begun];
}

/**
 * List the pictures at which nothing proves how near the blend of a skin stays to its surface.
 *
 * A solved picture was measured, and a certified line is proved as a whole. Between two solved pictures of any other
 * line a bound above one exceeds the allowed miss even before adding the measured error. A contact can turn twice without a
 * trace at the solved ones.
 *
 * @param keys The chosen keys in their order. The first one ends no line.
 * @param solved The solved poses, those of all keys among them.
 * @param bound The bound used to choose keys, in shares of the allowed miss.
 * @returns Numbers of pictures, rising.
 */
export function listUnprovenPictures(
  keys: readonly { readonly pose: number; readonly certified: boolean }[],
  solved: Iterable<number>,
  bound: (from: number, to: number) => number,
): readonly number[] {
  if (keys.every(({ certified }, index) => index === 0 || certified)) return [];
  const poses: readonly number[] = [...solved].sort((a, b) => a - b);
  const pictures: number[] = [];
  let at = 0;
  for (let i = 1; i < keys.length; ++i) {
    const { pose: end, certified } = keys[i]!;
    if (certified) continue;
    const start = keys[i - 1]!.pose;
    while (poses[at]! < start) ++at;
    const first = at;
    let open = false;
    for (; poses[at]! < end; ++at) {
      if (bound(poses[at]!, poses[at + 1]!) <= 1) continue;
      open = true;
      include(at);
    }
    // If each gap fits its own line, the measured endpoint errors on the
    // longer line can still exhaust the allowance. Keep that line open.
    if (!open) for (let gap = first; gap < at; ++gap) include(gap);
  }
  return pictures;

  function include(gap: number): void {
    const end = poses[gap + 1]!;
    for (let picture = Math.floor(poses[gap]!) + 1; picture < end; ++picture)
      pictures.push(picture);
  }
}

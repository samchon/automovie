/**
 * The first station of `from + k step` (k = 0, 1, ...) not past `to` at which `read` is greatest (`pick` 1) or least (`pick` -1); a
 * later equal value does not replace an earlier one. A sampled definition of a site such as the widest calf girth.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The limb law's `extreme`, read at the same millimetre grid from the run's start so f1's sites are reproduced.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One scan.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An absent (null) reading is never selected; a window without one reading is refused.
 * @evidence contracts/development/implementation.md#efficient-algorithms (to - from) / step + 1 reads.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure scan coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains nothing beyond its scalar result.
 */
export function humanPathRunsExtreme(read: (s: number) => number | null, from: number, to: number, step: number, pick: 1 | -1): number {
  if (step <= 0 || to < from)
    throw new Error("extreme needs an ordered window and a positive step");
  let best: number | null = null;
  let value: number = 0;
  for (let s: number = from; s <= to; s += step) {
    const v: number | null = read(s);
    if (v === null) continue;
    if (best === null || pick * v > pick * value) {
      best = s;
      value = v;
    }
  }
  if (best === null) throw new Error("extreme found no reading in its window");
  return best;
}

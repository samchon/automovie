/**
 * Scale a digit's circumferential root-merge blend chords proportionally to
 * the realized-over-reference reach ratio with exact bilateral phase reversal.
 *
 * Mathematical basis (`Derived`):
 * - Under homothetic scaling of a digit section by `scale = R_realized / R_ref > 0`,
 *   blend chords scale linearly (`c'_k = scale * c_k`) to preserve curvature
 *   ratio and web clearance proportion.
 * - Under bilateral reflection across the median plane (`mirrored = true`),
 *   uniform phase index `k in {0, ..., n - 1}` maps by the involution
 *   `k -> (n - k) mod n`, preserving `k = 0` (`+u`) and (for even `n`)
 *   `k = n / 2` (`-u`) while swapping `+v` and `-v`.
 */
export function scaleHumanDigitRootChords(
  chordsMm: readonly number[],
  scale: number,
  mirrored: boolean,
): number[] {
  if (chordsMm.length === 0)
    throw new Error("digit root chord scaling requires non-empty chords");
  if (!Number.isFinite(scale) || scale <= 0)
    throw new Error("digit root chord scaling requires positive scale");
  const n: number = chordsMm.length;
  return Array.from({ length: n }, (_: unknown, k: number): number => {
    const sourceIndex: number = mirrored ? (n - k) % n : k;
    const chord: number = scale * chordsMm[sourceIndex]!;
    if (!Number.isFinite(chord) || chord <= 0)
      throw new Error("digit root chord scaling requires positive finite chord values");
    return chord;
  });
}

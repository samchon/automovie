/**
 * Choose a single symmetric part owner for one triangle of a shape capture.
 *
 * Picking the first corner depends on triangle winding, which flips across a
 * mirror plane and creates saw teeth along one side of a symmetric seam. Using
 * the majority owner (and breaking triple-junction ties by unmirrored part name)
 * makes every face's mask owner invariant to corner permutation and reflection.
 */
export function ownHumanShapeFace(
  owners: ArrayLike<number>,
  indices: ArrayLike<number>,
  parts: readonly string[],
  offset: number,
): number {
  const a: number = owners[indices[offset]!]!;
  const b: number = owners[indices[offset + 1]!]!;
  const c: number = owners[indices[offset + 2]!]!;
  if (a === b || a === c) return a;
  if (b === c) return b;
  const key = (owner: number): string => parts[owner]!.replace(/\.right$/u, "");
  let best: number = a;
  let bestKey: string = key(a);
  for (const candidate of [b, c]) {
    const candidateKey: string = key(candidate);
    if (candidateKey < bestKey) {
      best = candidate;
      bestKey = candidateKey;
    }
  }
  return best;
}

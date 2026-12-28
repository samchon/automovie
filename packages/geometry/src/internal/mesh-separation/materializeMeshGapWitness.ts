import type { IMeshGapWitness } from "./IMeshGapWitness";

/**
 * Materialize the two witness 3D coordinates from the recorded winning feature
 * and shares without re-evaluating segment or corner-face distances.
 */
export function materializeMeshGapWitness(
  witness: IMeshGapWitness,
): { first: number[]; second: number[] } {
  const a: Float64Array = witness.firstCorners!;
  const b: Float64Array = witness.secondCorners!;
  if (witness.kind === 0) {
    const { i, j, k, l, s0, s1 }: IMeshGapWitness = witness;
    return {
      first: [
        a[i]! + s0 * (a[j]! - a[i]!),
        a[i + 1]! + s0 * (a[j + 1]! - a[i + 1]!),
        a[i + 2]! + s0 * (a[j + 2]! - a[i + 2]!),
      ],
      second: [
        b[k]! + s1 * (b[l]! - b[k]!),
        b[k + 1]! + s1 * (b[l + 1]! - b[k + 1]!),
        b[k + 2]! + s1 * (b[l + 2]! - b[k + 2]!),
      ],
    };
  }
  const { i, s0, s1, s2 }: IMeshGapWitness = witness;
  const corners: Float64Array = witness.kind === 1 ? a : b;
  const other: Float64Array = witness.kind === 1 ? b : a;
  const corner: number[] = [corners[i]!, corners[i + 1]!, corners[i + 2]!];
  const facing: number[] = [
    s0 * other[0]! + s1 * other[3]! + s2 * other[6]!,
    s0 * other[1]! + s1 * other[4]! + s2 * other[7]!,
    s0 * other[2]! + s1 * other[5]! + s2 * other[8]!,
  ];
  return witness.kind === 1
    ? { first: corner, second: facing }
    : { first: facing, second: corner };
}

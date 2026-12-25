import { decaySubdivisionSharpness } from "../subdivision-refinement/decaySubdivisionSharpness";
import type { SubdivisionRingPoints } from "./SubdivisionRingPoints";
import { prepareSubdivisionRingEigenbasis } from "./prepareSubdivisionRingEigenbasis";
import { prepareSubdivisionRingStep } from "./prepareSubdivisionRingStep";
import { smoothLimit } from "./smoothLimit";

/**
 * Exact affine weights of a subdivision ring's limit position.
 *
 * Returns weights over the ring points ordered as centre, fan edges, then fan
 * faces. The ring sharpness is first decayed by the caller's current level, and
 * any remaining fractional semi-sharpness is spent by the same
 * `stepSubdivisionRing` linear steps `limitSubdivisionLevel` uses. Smooth masks
 * come from `smoothLimit` (Halstead, Kass and DeRose 1993); the single-sharp
 * case uses the linear limit of `prepareSubdivisionRingEigenbasis`; two sharp
 * edges use the crease rule `(E0 + 4 V + E1) / 6` of `readSubdivisionRingLimit`;
 * three or more pin the corner at `V`. This returns only the position weights,
 * the part needed for a position StencilTable.
 */
export function prepareSubdivisionRingPositionWeights(
  sharpness: readonly number[],
  faceCount: number,
): number[] {
  const edges: number = sharpness.length;
  const size: number = 1 + edges + faceCount;
  const steps: Array<(ring: SubdivisionRingPoints) => SubdivisionRingPoints> = [];
  let current: number[] = sharpness.slice();
  while (current.some((s: number): boolean => s > 0 && s < 10)) {
    steps.push(prepareSubdivisionRingStep(current, faceCount));
    current = current.map(decaySubdivisionSharpness);
  }
  const sharp: number[] = [];
  current.forEach((s: number, i: number): void => {
    if (s > 0) sharp.push(i);
  });
  let weights: number[] = new Array<number>(size).fill(0);
  if (sharp.length === 0) {
    for (let j: number = 0; j < size; ++j)
      weights[j] = smoothLimit({
        ...basisRing(edges, faceCount, j),
        sharpness: current,
      }).position[0]!;
  } else if (sharp.length === 1) {
    const reader = prepareSubdivisionRingEigenbasis(current, faceCount);
    for (let j: number = 0; j < size; ++j)
      weights[j] = reader(basisRing(edges, faceCount, j)).limit[0]!;
  } else if (sharp.length === 2) {
    weights[0] = 4 / 6;
    weights[1 + sharp[0]!] = 1 / 6;
    weights[1 + sharp[1]!] = 1 / 6;
  } else weights[0] = 1;
  for (let s: number = steps.length - 1; s >= 0; --s) {
    const step = steps[s]!;
    const previous: number[] = new Array<number>(size).fill(0);
    for (let j: number = 0; j < size; ++j) {
      const output: SubdivisionRingPoints = step(
        basisRing(edges, faceCount, j),
      );
      let sum: number = weights[0]! * output.centre[0]!;
      for (let e: number = 0; e < edges; ++e)
        sum += weights[1 + e]! * output.edges[3 * e]!;
      for (let f: number = 0; f < faceCount; ++f)
        sum += weights[1 + edges + f]! * output.diagonals[3 * f]!;
      previous[j] = sum;
    }
    weights = previous;
  }
  return weights;
}

function basisRing(
  edges: number,
  faceCount: number,
  index: number,
): SubdivisionRingPoints {
  const centre: number[] = [0, 0, 0];
  const ringEdges: number[] = new Array<number>(3 * edges).fill(0);
  const diagonals: number[] = new Array<number>(3 * faceCount).fill(0);
  if (index === 0) centre[0] = 1;
  else if (index <= edges) ringEdges[3 * (index - 1)] = 1;
  else diagonals[3 * (index - 1 - edges)] = 1;
  return { centre, edges: ringEdges, diagonals };
}

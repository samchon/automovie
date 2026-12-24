import type { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

import { CLOSING_ROUNDS } from "./CLOSING_ROUNDS";

type IAnswer = AutoMoviePhysicsClearanceProof.IAnswer;
type IWorst = AutoMoviePhysicsClearanceProof.IWorst;

/**
 * Find a pose that the rig can take and that misses the gap, near the parts of a box in
 * which the proof found none.
 *
 * Where a loop has to close, the middle of a part hardly ever closes it exactly. So the
 * middles are read as they are, the deepest of them is moved until the loops close, and
 * that pose is read again. The first one that still misses its gap is taken. A part is so
 * small that no other one can be deeper by more than its poses differ.
 *
 * @param near Reads the pair at a point without asking whether the rig allows it.
 * @param close Moves a point until the loops close, as far as they do.
 * @param read Reads the pair at a point, and gives `null` when the rig does not allow it.
 * @param left Number of poses that may still be placed. Those of the last call may go
 *   beyond it by none.
 * @returns The answer with its witness, or as it was.
 */
export function findWitness(
  answer: IAnswer,
  near: (at: Float64Array) => IWorst | null,
  close: (at: Float64Array) => Float64Array,
  read: (at: Float64Array) => IWorst | null,
  left: () => number,
): IAnswer {
  const middles: { readonly index: number; readonly worst: IWorst }[] = [];
  for (const [index, { from, to, worst }] of answer.spans.entries()) {
    if (worst !== null) continue;
    if (left() < 1) break;
    const found: IWorst | null = near(from.map((value, k) => value + (to[k]! - value) / 2));
    if (found !== null) middles.push({ index, worst: found });
  }
  for (const { index, worst } of middles.sort((a, b) => a.worst.distance - b.worst.distance || a.index - b.index)) {
    if (left() < CLOSING_ROUNDS * (2 * worst.at.length + 1) + 2) break;
    const found: IWorst | null = read(close(worst.at));
    if (found === null) continue;
    return { ...answer, type: "below", spans: answer.spans.map((span, at) => at === index ? { ...span, worst: found } : span), reason: null };
  }
  return answer;
}

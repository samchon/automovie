import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import type { ISparseLdl } from "../sparse-linear-algebra/ISparseLdl";
import { prepareSparseLdl } from "../sparse-linear-algebra/prepareSparseLdl";
import { solveSparseLdl } from "../sparse-linear-algebra/solveSparseLdl";

/**
 * Solve the heat of a surface for each bone.
 *
 * One sparse factor serves every bone. What an answer misses is read along each edge from the
 * difference of its two ends, so a stiff edge pulls both by the same amount in opposite ways and its
 * rounding stays between them. The factor turns the miss into a correction. An answer is met once
 * its correction moves nothing by more than `NEAR` of its greatest share, which bounds the error of
 * a share itself. What a row misses does not: a thin triangle binds two corners so that both can be
 * wrong together within the rounding of their rows.
 *
 * @param heats What each vertex gives away on its own, to bones and to vertices of a known share.
 * @param edges What two vertices pass to each other, as the negative entries of the matrix.
 * @param loads What each vertex takes, for each bone.
 * @reference Demmel and others 2006, "Error bounds from extra-precise iterative refinement",
 *   doi 10.1145/1141885.1141894, with its
 *   [implementation](https://github.com/Reference-LAPACK/lapack/blob/master/SRC/dla_porfsx_extended.f):
 *   the end by the size of the correction, while each one is at most half of the last
 */
export function solveCoverHeat(
  heats: Float64Array,
  edges: readonly IQuadraticEdge[],
  loads: readonly Float64Array[],
): Float64Array[] {
  if (loads.length === 0) return [];
  const n: number = heats.length;
  const from: Int32Array = new Int32Array(edges.length);
  const to: Int32Array = new Int32Array(edges.length);
  const ties: Float64Array = new Float64Array(edges.length);
  const diagonal: Float64Array = heats.slice();
  edges.forEach(({ row, column, value }: IQuadraticEdge, e: number): void => {
    from[e] = row;
    to[e] = column;
    ties[e] = value;
    diagonal[row]! -= value;
    diagonal[column]! -= value;
  });
  const factor: ISparseLdl | undefined = prepareSparseLdl(diagonal, edges);
  if (factor === undefined) throw new RangeError("A vertex of the cover takes no heat and passes none");

  const answers: Float64Array[] = [];
  for (let first: number = 0; first < loads.length; first += BLOCK)
    answers.push(...solve(factor, loads.slice(first, first + BLOCK)));
  return answers;

  function solve(factor: ISparseLdl, block: readonly Float64Array[]): Float64Array[] {
    const channels: number = block.length;
    const load: Float64Array = new Float64Array(n * channels);
    for (let c: number = 0; c < channels; ++c)
      for (let i: number = 0; i < n; ++i) load[i * channels + c] = block[c]![i]!;
    const answer: Float64Array = solveSparseLdl(factor, load, channels);
    /** The last correction of each channel, at first the answer itself. */
    const last: Float64Array = new Float64Array(channels);
    for (let k: number = 0; k < answer.length; ++k)
      last[k % channels] = Math.max(last[k % channels]!, Math.abs(answer[k]!));
    const open: Set<number> = new Set(last.keys());
    while (open.size > 0) {
      const step: Float64Array = solveSparseLdl(factor, miss(load, answer, channels), channels);
      for (const c of open) {
        let moved: number = 0;
        let greatest: number = 0;
        for (let k: number = c; k < answer.length; k += channels) {
          moved = Math.max(moved, Math.abs(step[k]!));
          answer[k]! += step[k]!;
          greatest = Math.max(greatest, Math.abs(answer[k]!));
        }
        if (moved <= NEAR * greatest) open.delete(c);
        else if (moved <= last[c]! / 2) last[c] = moved;
        else throw new RangeError(`The heat of a cover does not settle: a correction of ${moved} follows ${last[c]}`);
      }
    }
    return block.map((_, c) => Float64Array.from({ length: n }, (_, i) => answer[i * channels + c]!));
  }

  /** What each row still lacks of its load. */
  function miss(load: Float64Array, answer: Float64Array, channels: number): Float64Array {
    const out: Float64Array = new Float64Array(load.length);
    for (let i: number = 0, k: number = 0; i < n; ++i)
      for (let c: number = 0; c < channels; ++c, ++k) out[k] = load[k]! - heats[i]! * answer[k]!;
    for (let e: number = 0; e < ties.length; ++e) {
      const a: number = from[e]! * channels;
      const b: number = to[e]! * channels;
      const tie: number = ties[e]!;
      for (let c: number = 0; c < channels; ++c) {
        const flow: number = tie * (answer[a + c]! - answer[b + c]!);
        out[a + c]! += flow;
        out[b + c]! -= flow;
      }
    }
    return out;
  }
}

/** Bones that share one pass over the factor. */
const BLOCK: number = 8;

/** The share of the greatest answer that the last correction may move. */
const NEAR: number = 1e-12;

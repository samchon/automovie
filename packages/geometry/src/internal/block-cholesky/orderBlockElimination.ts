import type { IBlockCholeskyPattern } from "./IBlockCholeskyPattern";

/**
 * Order the blocks by minimum degree and list the fill of that elimination.
 *
 * A block's degree is the number of variables in the other blocks it is still
 * joined to, which is the external degree of a supervariable in AMD
 * (`DrTimothyAldenDavis/SuiteSparse@39d0c10`, BSD-3-Clause,
 * `AMD/Source/amd_2.c:1462`). Ties go to the lower index. The graph has a few
 * hundred blocks at most, so eliminating a block joins its neighbours
 * explicitly, as in `google-deepmind/mujoco@da8449a1` (Apache-2.0,
 * `src/engine/engine_util_sparse.c:2276-2411`), and the degrees stay exact.
 *
 * The result gives, for each elimination step, the caller's block and the later
 * steps joined to it in ascending order. Those are the rows of its factor.
 *
 * @reference [SuiteSparse](https://github.com/DrTimothyAldenDavis/SuiteSparse): the
 * external degree of a supervariable in AMD
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): joining the
 * neighbours of an eliminated block explicitly
 */
export function orderBlockElimination(
  pattern: IBlockCholeskyPattern,
): { block: number; below: number[] }[] {
  const { sizes, pairs } = pattern;
  const count: number = sizes.length;
  const joined: Uint8Array = new Uint8Array(count * count);
  const degree: Float64Array = new Float64Array(count);
  const join = (a: number, b: number): void => {
    if (a === b || joined[a * count + b] === 1) return;
    joined[a * count + b] = 1;
    joined[b * count + a] = 1;
    degree[a]! += sizes[b]!;
    degree[b]! += sizes[a]!;
  };
  for (const [a, b] of pairs) join(a, b);

  const step: Int32Array = new Int32Array(count).fill(-1);
  const eliminated: { block: number; below: number[] }[] = [];
  for (let at: number = 0; at < count; ++at) {
    let block: number = -1;
    for (let b: number = 0; b < count; ++b)
      if (step[b] === -1 && (block === -1 || degree[b]! < degree[block]!))
        block = b;
    step[block] = at;
    const below: number[] = [];
    for (let b: number = 0; b < count; ++b)
      if (step[b] === -1 && joined[block * count + b] === 1) below.push(b);
    for (let i: number = 0; i < below.length; ++i) {
      degree[below[i]!]! -= sizes[block]!;
      for (let j: number = 0; j < i; ++j) join(below[i]!, below[j]!);
    }
    eliminated.push({ block, below });
  }
  for (const one of eliminated)
    one.below = one.below.map((b) => step[b]!).sort((a, b) => a - b);
  return eliminated;
}

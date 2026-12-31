import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

/**
 * Prepare a zero-allocation morph-target evaluator backed by sparse non-zero
 * delta tables and a reused `Float64Array` scratch buffer.
 *
 * A dense target is packed by nonzero component. A sparse target
 * (glTF sparse accessor: strictly increasing vertex `indices` with one delta
 * triple each) lists its components directly. Compact corrective targets move
 * only a small joint neighbourhood, so neither form scans millions of zero
 * entries per evaluation.
 *
 * With a displacement buffer, accumulate from zero instead of the rest
 * point. The same sparse tables serve the driven mesh and its residual.
 * A subset only defines the requested components at their original
 * offsets. A later full pose restores the entire borrowed buffer.
 */
export function prepareMorphedPositionsBuffer(
  mesh: IAutoMovieMesh,
): (
  morphWeights: readonly (number | undefined)[] | undefined,
  displacement?: Float64Array,
  subset?: ArrayLike<number>,
  needed?: Uint8Array,
) => Float64Array {
  const rest: Float64Array = Float64Array.from(mesh.positions);
  const targets: readonly ISparseMorphTarget[] = (mesh.targets ?? []).map(
    (target: IAutoMovieMeshMorphTarget): ISparseMorphTarget => {
      const src: readonly number[] | Float32Array = target.positions;
      const vertices: readonly number[] | Uint32Array | null =
        target.indices ?? null;
      let count: number = 0;
      for (let i: number = 0; i < src.length; ++i) if (src[i] !== 0) ++count;
      const indices = new Int32Array(count);
      const deltas = new Float64Array(count);
      let at = 0;
      if (vertices !== null) {
        // A sparse accessor already locates each row. Read it once, then
        // pack just its moving components in the same order as a dense field.
        for (let row = 0; row < vertices.length; ++row) {
          const offset = 3 * vertices[row]!;
          const x = src[3 * row]!;
          const y = src[3 * row + 1]!;
          const z = src[3 * row + 2]!;
          if (x !== 0) {
            indices[at] = offset;
            deltas[at++] = x;
          }
          if (y !== 0) {
            indices[at] = offset + 1;
            deltas[at++] = y;
          }
          if (z !== 0) {
            indices[at] = offset + 2;
            deltas[at++] = z;
          }
        }
        return { indices, deltas };
      }
      for (let i: number = 0; i < src.length; ++i) {
        const d: number = src[i]!;
        if (d !== 0) {
          indices[at] = i;
          deltas[at] = d;
          ++at;
        }
      }
      return { indices, deltas };
    },
  );
  let scratch: Float64Array | undefined;
  let support: ReturnType<typeof transpose> | undefined;
  // A pose borrows the working buffer until the next weighted pose. Remember
  // active targets, not vertices, so disconnected rows cost nothing to reset.
  const previous = new Uint32Array(targets.length);
  let active = 0;
  let writes = rest.length;
  return (
    morphWeights: readonly (number | undefined)[] | undefined,
    displacement?: Float64Array,
    subset?: ArrayLike<number>,
    needed?: Uint8Array,
  ): Float64Array => {
    if (subset || needed) {
      let result = displacement ?? rest;
      const length = subset?.length ?? rest.length / 3;
      if (!length) return result;
      const rows = morphWeights?.length && targets.length
        ? (support ??= transpose(targets, rest.length))
        : undefined;
      if (!rows && !displacement) return rest;
      for (let at = 0; at < length; ++at) {
        const vertex = subset?.[at] ?? at;
        if (needed && !needed[vertex]) continue;
        for (let i = 3 * vertex; i < 3 * vertex + 3; ++i) {
          let value = displacement ? 0 : rest[i]!;
          if (rows)
            for (let k = rows.starts[i]!; k < rows.starts[i + 1]!; ++k) {
              const weight = morphWeights![rows.ordinals[k]!] ?? 0;
              if (!weight) continue;
              if (result === rest) {
                // The first active component may follow requested rest
                // points. Restore this prefix only, never the whole mesh.
                scratch ??= new Float64Array(rest.length);
                result = scratch;
                writes = rest.length;
                for (let j = 0; j <= at; ++j) {
                  const v = subset?.[j] ?? j;
                  if (needed && !needed[v]) continue;
                  for (let d = 3 * v; d < 3 * v + 3; ++d) result[d] = rest[d]!;
                }
              }
              value += weight * rows.deltas[k]!;
            }
          if (result !== rest) result[i] = value;
        }
      }
      return result;
    }
    let result: Float64Array = displacement?.fill(0) ?? rest;
    if (morphWeights === undefined) return result;
    for (let t: number = 0; t < targets.length; ++t) {
      const weight: number = morphWeights[t] ?? 0;
      if (weight === 0) continue;
      const { indices, deltas }: ISparseMorphTarget = targets[t]!;
      if (!indices.length) continue;
      if (result === rest) {
        scratch ??= new Float64Array(rest.length);
        // Initialise once. For a dense pose a single copy costs no more
        // writes than restoring every component of every active target.
        if (writes >= rest.length) scratch.set(rest);
        else
          for (let j = 0; j < active; ++j) {
            const prior = targets[previous[j]!]!.indices;
            for (let k = 0; k < prior.length; ++k) {
              const index = prior[k]!;
              scratch[index] = rest[index]!;
            }
          }
        active = 0;
        writes = 0;
        result = scratch;
      }
      if (result === scratch) {
        previous[active++] = t;
        writes += indices.length;
      }
      for (let k: number = 0; k < indices.length; ++k) {
        const idx: number = indices[k]!;
        result[idx] = result[idx]! + weight * deltas[k]!;
      }
    }
    return result;
  };
}

interface ISparseMorphTarget {
  readonly indices: Int32Array;
  readonly deltas: Float64Array;
}

/** Scatter backwards from inclusive ends to retain declaration order. */
function transpose(targets: readonly ISparseMorphTarget[], length: number) {
  const starts = new Uint32Array(length + 1);
  for (const { indices } of targets)
    for (const i of indices) ++starts[i]!;
  for (let i = 1; i <= length; ++i) starts[i]! += starts[i - 1]!;
  const ordinals = new Uint32Array(starts[length]!);
  const deltas = new Float64Array(ordinals.length);
  for (let t = targets.length - 1; t >= 0; --t) {
    const target = targets[t]!;
    for (let k = target.indices.length - 1; k >= 0; --k) {
      const slot = --starts[target.indices[k]!]!;
      ordinals[slot] = t;
      deltas[slot] = target.deltas[k]!;
    }
  }
  return { starts, ordinals, deltas };
}

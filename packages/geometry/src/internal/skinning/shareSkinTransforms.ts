/**
 * Index repeated ordered influence rows after normalization. The hash
 * only selects a chain. Compare both halves of every binary64 value
 * before sharing, including the sign of zero and each joint ordinal.
 * Only repeated rows retain a transform, allocated on first use.
 */
export function shareSkinTransforms(
  count: number,
  stride: number,
  indices: Int32Array,
  weights: Float64Array,
) {
  if (count < 2) return undefined;
  const bits = new Uint32Array(weights.buffer, weights.byteOffset, 2 * weights.length);
  const heads = new Int32Array(count).fill(-1);
  const next = new Int32Array(count);
  const slots = new Int32Array(count).fill(-1);
  let size = 0;
  for (let vertex = 0; vertex < count; ++vertex) {
    const start = vertex * stride;
    if (vertex && equal(start, start - stride)) {
      share(vertex, vertex - 1);
      continue;
    }
    let hash = 0;
    for (let k = start; k < start + stride; ++k) {
      hash = Math.imul(hash ^ indices[k]!, 16777619);
      hash = Math.imul(hash ^ bits[2 * k]!, 16777619);
      hash = Math.imul(hash ^ bits[2 * k + 1]!, 16777619);
    }
    const bucket = ((hash ^ (hash >>> 16)) >>> 0) % count;
    let prior = heads[bucket]!;
    while (prior >= 0 && !equal(start, stride * prior)) prior = next[prior]!;
    if (prior >= 0) share(vertex, prior);
    else {
      next[vertex] = heads[bucket]!;
      heads[bucket] = vertex;
    }
  }
  if (!size) return undefined;
  return {
    slots,
    maps: new Array<Float64Array>(size),
    stamps: new Uint32Array(size),
  };

  function equal(a: number, b: number): boolean {
    for (let k = 0; k < stride; ++k, ++a, ++b)
      if (
        indices[a] !== indices[b] ||
        bits[2 * a] !== bits[2 * b] ||
        bits[2 * a + 1] !== bits[2 * b + 1]
      ) return false;
    return true;
  }

  function share(vertex: number, prior: number): void {
    if (slots[prior] === -1) slots[prior] = size++;
    slots[vertex] = slots[prior]!;
  }
}

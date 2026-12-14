/**
 * Restrict synchronous Jacobi updates to rows a later transfer can read.
 *
 * Each retained joint travels at most one edge per step. After R steps,
 * the entire four-slot row within R edges can depend on competitors up
 * to another R edges away. Keep the complete stencil at each step, then
 * shrink it by one edge. A fixed neighbour supplies its own value only.
 *
 * The sparse frontier follows PETSc f4e20a06 MatIncreaseOverlap_SeqAIJ
 * (BSD-2-Clause). The CSR here stores only active rows. Seed the first
 * ring from any fixed columns separately.
 */
export function orderHumanSkinUpdates(
  activeCount: number,
  iterations: number,
  offsets: Int32Array,
  ends: Int32Array,
  neighbours: Int32Array,
  retained: Uint8Array,
  order: Int32Array,
): Int32Array {
  const prefix: Int32Array = new Int32Array(2 * iterations);
  let tail: number = 0;
  for (let s: number = 0; s < activeCount; ++s)
    if (retained[s]) order[tail++] = s;
  prefix[0] = tail;
  for (let s: number = 0; s < activeCount; ++s) {
    if (retained[s]) continue;
    for (let k: number = offsets[s]!; k < ends[s]!; ++k) {
      const next: number = neighbours[k]!;
      if (next < activeCount || !retained[next]) continue;
      retained[s] = 1;
      order[tail++] = s;
      break;
    }
  }
  let cursor: number = 0;
  for (let ring: number = 1; ring < prefix.length; ++ring) {
    const end: number = prefix[ring - 1]!;
    while (cursor < end) {
      const s: number = order[cursor++]!;
      for (let k: number = offsets[s]!; k < ends[s]!; ++k) {
        const next: number = neighbours[k]!;
        if (next >= activeCount || retained[next]) continue;
        retained[next] = 1;
        order[tail++] = next;
      }
    }
    prefix[ring] = tail;
  }
  // The final read must skip outer dependencies whose latest buffer
  // can belong to an earlier iteration.
  for (let i: number = prefix[iterations]!; i < tail; ++i)
    retained[order[i]!] = 0;
  return prefix;
}

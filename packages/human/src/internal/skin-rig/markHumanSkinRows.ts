/** Mark surviving construction rows for both neutral and bound projections. */
export function markHumanSkinRows(
  count: number,
  indices: readonly number[] | Uint32Array,
) {
  const remap = new Int32Array(count);
  let used = 0;
  for (const vertex of indices) {
    if (remap[vertex] === undefined)
      throw new Error(`Skin triangle references a missing vertex ${vertex}.`);
    if (remap[vertex] === 0) {
      remap[vertex] = 1;
      ++used;
    }
  }
  return { remap, used };
}

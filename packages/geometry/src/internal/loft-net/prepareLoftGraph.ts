/**
 * Group edges by the vertices that move together. A face on one side has an
 * identical twin. The triangles across the plane can have an unmatched diagonal,
 * so each contributes half its energy at both ends, even at a reflected end.
 */
export function prepareLoftGraph(
  indices: Uint32Array,
  owners: Int32Array,
  count: number,
) {
  const corners: number[] = [];
  const firsts: number[] = [0];
  const scales: number[] = [];
  const from: number[] = [];
  const to: number[] = [];
  const reflected = (id: number): boolean => id >= count &&
    owners[id] === owners[id -
    count];
  const starts = new Uint32Array(owners.length + 1);
  for (const id of indices) ++starts[id + 1]!;
  for (let i = 0; i < owners.length; ++i) starts[i + 1]! += starts[i]!;
  const incident = new Uint32Array(indices.length);
  const next = starts.slice();
  for (let f = 0; f < indices.length; f += 3) {
    const face = [indices[f]!, indices[f + 1]!, indices[f + 2]!];
    for (const id of face) incident[next[id]!++] = f;
    if (Math.min(...face) >= count) continue;
    // A triangle has at most one group of two or more corners of one owner.
    const group = face.filter((id) =>
      face.some((other) => other !== id && owners[other] === owners[id]),
    );
    if (!group.length) continue;
    const base = group.find((id) => id < count);
    // On the far side alone the two corners use the frame of their twins.
    const ids = base === undefined
      ? group.map((id) => id - count)
      : [base, ...group.filter((id) => id !== base)];
    corners.push(ids[0]!, ids[1]!, ids[2] ?? -1);
    scales.push(Math.max(...face) < count ? 1 : 0.5);
    for (const one of ids) for (const other of ids) {
      if (one === other) continue;
      from.push(one % count);
      to.push(
        other % count + (reflected(one) !== reflected(other) ? count : 0),
      );
    }
    firsts.push(from.length);
  }

  // Group both contributions to an edge in first occurrence order. Direct
  // addressing also keeps a pole with many neighbours linear in its degree.
  const rows = new Uint32Array(count + 1);
  for (const id of from) ++rows[id + 1]!;
  for (let id = 0; id < count; ++id) rows[id + 1]! += rows[id]!;
  const ends = rows.slice();
  const ordered = new Uint32Array(from.length);
  from.forEach((id, k) => {
    ordered[ends[id]!++] = k;
  });
  const entries = new Uint32Array(from.length);
  const seen = new Int32Array(2 * count).fill(-1);
  const columns: number[] = [];
  const flips: number[] = [];
  for (let id = 0; id < count; ++id) {
    const begin = rows[id]!;
    rows[id] = columns.length;
    for (let j = begin; j < rows[id + 1]!; ++j) {
      const k = ordered[j]!;
      const other = to[k]!;
      if (seen[other]! < rows[id]!) {
        seen[other] = columns.length;
        columns.push(other % count);
        flips.push(other < count ? 1 : -1);
      }
      entries[k] = seen[other]!;
    }
  }
  rows[count] = columns.length;

  // Only after the fold are the independent systems known.
  const component = new Int32Array(count).fill(-1);
  const groups: { ids: number[]; parts: number[] }[] = [];
  for (let id = 0; id < count; ++id) {
    if (component[id]! >= 0) continue;
    const ids = [id];
    component[id] = groups.length;
    for (let i = 0; i < ids.length; ++i) {
      const v = ids[i]!;
      for (let j = rows[v]!; j < rows[v + 1]!; ++j) {
        const other = columns[j]!;
        if (component[other]! >= 0) continue;
        component[other] = groups.length;
        ids.push(other);
      }
    }
    groups.push({ ids, parts: [] });
  }
  for (let f = 0; f < scales.length; ++f)
    groups[component[corners[3 * f]!]!]!.parts.push(f);
  return {
    starts,
    incident,
    rows,
    entries,
    firsts: Uint32Array.from(firsts),
    corners: Int32Array.from(corners),
    scales: Float64Array.from(scales),
    columns: Uint32Array.from(columns),
    flips: Int8Array.from(flips),
    blocks: groups.map(({ ids, parts }) => ({
      ids: Uint32Array.from(ids),
      parts: Uint32Array.from(parts),
    })),
  };
}

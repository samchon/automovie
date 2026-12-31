/**
 * Call-scoped coordinate-compressed interval index over open spans and exact point instants.
 *
 * Mapping each compressed endpoint index `p` to even slot `2p` for point `[p, p]` and odd
 * slot range `[2l + 1, 2r - 1]` for open span `(l, r)` makes open-interval overlap plus
 * identical-point overlap equivalent to closed integer slot-range intersection.
 *
 * Each node stores disjoint `cover` (intervals covering the entire node range) and `partial`
 * (intervals intersecting without covering), avoiding intra-node duplicate visits.
 */
export function indexContacts(
  endpoints: readonly number[],
  capacity: number,
): {
  readonly insert: (id: number, from: number, to: number) => void;
  readonly query: (from: number, to: number) => readonly number[];
} {
  const sorted = [...endpoints].sort((a, b) => a - b);
  const coords: number[] = [];
  for (const value of sorted)
    if (coords.length === 0 || coords[coords.length - 1] !== value) coords.push(value);
  const rank = new Map<number, number>();
  for (let i = 0; i < coords.length; ++i) rank.set(coords[i]!, i);
  const maxSlot: number = Math.max(0, 2 * coords.length - 2);
  const treeSize: number = 4 * (maxSlot + 1);
  const cover: (number[] | undefined)[] = new Array(treeSize);
  const partial: (number[] | undefined)[] = new Array(treeSize);
  const seen = new Int32Array(capacity);
  let stamp = 0;

  const slotRange = (from: number, to: number): readonly [number, number] | null => {
    const l = rank.get(from);
    const r = rank.get(to);
    if (l === undefined || r === undefined || l > r) return null;
    return l === r ? [2 * l, 2 * l] : [2 * l + 1, 2 * r - 1];
  };

  const insert = (id: number, from: number, to: number): void => {
    const range = slotRange(from, to);
    if (range === null) return;
    const [ql, qr] = range;
    const add = (node: number, nl: number, nr: number): void => {
      if (ql <= nl && nr <= qr) {
        let covList = cover[node];
        if (covList === undefined) {
          covList = [];
          cover[node] = covList;
        }
        covList.push(id);
        return;
      }
      let partList = partial[node];
      if (partList === undefined) {
        partList = [];
        partial[node] = partList;
      }
      partList.push(id);
      const mid = (nl + nr) >>> 1;
      if (ql <= mid) add(2 * node, nl, mid);
      if (qr > mid) add(2 * node + 1, mid + 1, nr);
    };
    add(1, 0, maxSlot);
  };

  const query = (from: number, to: number): readonly number[] => {
    const range = slotRange(from, to);
    if (range === null) return [];
    const [ql, qr] = range;
    ++stamp;
    const hits: number[] = [];
    const collect = (list: readonly number[] | undefined): void => {
      if (list === undefined) return;
      for (let i = 0; i < list.length; ++i) {
        const id = list[i]!;
        if (seen[id] !== stamp) {
          seen[id] = stamp;
          hits.push(id);
        }
      }
    };
    const visit = (node: number, nl: number, nr: number): void => {
      if (cover[node] === undefined && partial[node] === undefined) return;
      collect(cover[node]);
      if (ql <= nl && nr <= qr) {
        collect(partial[node]);
        return;
      }
      const mid = (nl + nr) >>> 1;
      if (ql <= mid) visit(2 * node, nl, mid);
      if (qr > mid) visit(2 * node + 1, mid + 1, nr);
    };
    visit(1, 0, maxSlot);
    if (hits.length > 1) hits.sort((a, b) => a - b);
    return hits;
  };

  return { insert, query };
}

/**
 * Reduced disks in Figure 4 and Table 1 of Takayama, Panozzo and
 * Sorkine-Hornung, Pattern-Based Quadrangulation for N-Sided Patches (2014).
 * Number the rim first, starting on the longest side. Each digit or letter
 * denotes one vertex in a cyclic face. Inserting a flow subdivides an edge
 * and all its opposite edges, ending at the rim again.
 */
export function patchPattern(
  sides: readonly (readonly number[])[],
  vertex: () => number,
  emit: (face: number[]) => void,
): void {
  const n = sides.length;
  const length = (i: number): number => sides[(i + n) % n]!.length - 1;
  let start = 0;
  for (let i = 1; i < n; ++i) if (length(i) > length(start)) start = i;
  const reverse = length(start - 1) > length(start + 1);
  const order = Array.from({ length: n }, (_, i) => {
    const side = sides[(start + (reverse ? n - i : i)) % n]!;
    return reverse ? [...side].reverse() : side;
  });
  const rim = order.flatMap((side) => side.slice(0, -1));
  const a = order[0]!.length - 1;
  const b = order[1]!.length - 1;
  const opposite = order[3]?.length ?? 2;
  const face = (ids: number[]): void => emit(reverse ? ids.reverse() : ids);
  if (rim.length === 4) return face(rim);
  if (n === 3) return disk("0165 1236 6345", 6, (a - 4) / 2);
  if (n === 4) {
    if (a === b) return disk("0165 1236 6345", 6, a - 2);
    if (b === 1) return disk("0165 1276 2347 6745", 6, (a - 3) / 2);
    return disk("0187 1298 23a9 345a a569 9678", 8, (a - b - 2) / 2, 2, b - 2);
  }
  if (n === 5) {
    if (a === 2) return disk("0145 1234", 6, 0);
    if (a === b + 1) return disk("0123 0345", 6, b - 1);
    if (b === 1) return disk("0189 1238 8349 9456 9670", 8, (a - 4) / 2);
    return disk(
      "01a9 12ba 23cb 34dc 456d d67c c78b b89a",
      10,
      (a - b - 3) / 2,
      3,
      b - 2,
    );
  }
  if (n === 6) {
    if (a === opposite - 1) return disk("0125 5234", 6, a - 1);
    if (a === b) return disk("0189 1238 8349 9456 9670", 8, a - 2);
    if (b === 1)
      return disk("018a 1298 23b9 89ba 345b b56a a670", 8, (a - opposite - 1) / 2, 1, opposite - 2);
    return disk(
      "01c9 12bc 23ab 345a a56b cbed b67e e78d d89c",
      10,
      (a - b - 2) / 2,
      2,
      b - 2,
    );
  }

  // Beyond the table's six sides a central vertex joins alternate
  // boundary vertices. Even parity closes the last quad exactly.
  const centre = vertex();
  for (let i = 0; i < rim.length; i += 2)
    face([rim[i]!, rim[i + 1]!, rim[(i + 2) % rim.length]!, centre]);

  function disk(
    pattern: string,
    size: number,
    x: number,
    second = 0,
    y = 0,
  ): void {
    const cells = pattern.split(" ").map((quad) =>
      Array.from(quad, (v) => parseInt(v, 16)),
    );
    const key = (u: number, v: number): number => 16 * Math.min(u, v) +
      Math.max(u, v);
    const links = new Map<number, number[]>();
    for (const cell of cells)
      for (let i = 0; i < 4; ++i) {
        const edge = key(cell[i]!, cell[(i + 1) % 4]!);
        const other = key(cell[(i + 2) % 4]!, cell[(i + 3) % 4]!);
        const list = links.get(edge) ?? [];
        list.push(other);
        links.set(edge, list);
      }
    const extras = new Map<number, number>();
    function expand(i: number, count: number): void {
      if (!count) return;
      const flow = new Set([key(i, i + 1)]);
      for (const edge of flow) {
        extras.set(edge, count);
        for (const other of links.get(edge)!) flow.add(other);
      }
    }
    expand(0, x);
    expand(second, y);
    const corners: number[] = [];
    const between = new Map<number, number[]>();
    let cursor = 0;
    for (let i = 0; i < size; ++i) {
      corners.push(rim[cursor++]!);
      const j = (i + 1) % size;
      const edge = key(i, j);
      const end = cursor + (extras.get(edge) ?? 0);
      const samples = rim.slice(cursor, end);
      between.set(edge, i < j ? samples : samples.reverse());
      cursor = end;
    }
    function line(u: number, v: number): number[] {
      const edge = key(u, v);
      let inner = between.get(edge);
      if (!inner) {
        inner = Array.from({ length: extras.get(edge) ?? 0 }, vertex);
        between.set(edge, inner);
      }
      corners[u] ??= vertex();
      corners[v] ??= vertex();
      return [corners[u]!, ...(u < v ? inner : [...inner].reverse()), corners[v]!];




    }
    for (const cell of cells) {
      const [p, q, r, s] = cell as [number, number, number, number];
      const left = line(p, s), right = line(q, r);
      let row = line(p, q);
      for (let j = 1; j < left.length; ++j) {
        const next = j + 1 === left.length
          ? line(s, r)
          : [
              left[j]!,
              ...Array.from({ length: row.length - 2 }, vertex),
              right[j]!,
            ];
        for (let i = 1; i < row.length; ++i)
          face([row[i - 1]!, row[i]!, next[i]!, next[i - 1]!]);
        row = next;
      }
    }
  }
}

const SMALL_STAR_LIMIT: number = 24;
const FROM_BUF: Int32Array = new Int32Array(SMALL_STAR_LIMIT);
const TO_BUF: Int32Array = new Int32Array(SMALL_STAR_LIMIT);

/**
 * The vertices around one vertex, in the order in which its faces run.
 *
 * @param faces Vertex triples of the mesh.
 * @param star The faces of the vertex.
 * @returns Null where the faces close no single ring.
 */
export function chainStar(
  faces: ArrayLike<number>,
  star: readonly number[],
  vertex: number,
): number[] | null {
  const m: number = star.length;
  if (m === 0) return null;
  if (m <= SMALL_STAR_LIMIT) {
    for (let i: number = 0; i < m; ++i) {
      const f3: number = 3 * star[i]!;
      const a: number = faces[f3]!;
      const b: number = faces[f3 + 1]!;
      const c: number = faces[f3 + 2]!;
      if (a === vertex) {
        FROM_BUF[i] = b;
        TO_BUF[i] = c;
      } else if (b === vertex) {
        FROM_BUF[i] = c;
        TO_BUF[i] = a;
      } else {
        FROM_BUF[i] = a;
        TO_BUF[i] = b;
      }
    }
    const start: number = FROM_BUF[0]!;
    const ring: number[] = [start];
    let cur: number = TO_BUF[0]!;
    let used: number = 1;
    while (ring.length < m) {
      if (cur === start) return null;
      let found: number = -1;
      for (let i: number = 1; i < m; ++i) {
        if ((used & (1 << i)) === 0 && FROM_BUF[i] === cur) {
          found = i;
          break;
        }
      }
      if (found < 0) return null;
      used |= 1 << found;
      ring.push(cur);
      cur = TO_BUF[found]!;
    }
    return cur === start ? ring : null;
  }
  const next: Map<number, number> = new Map();
  for (let i: number = 0; i < m; ++i) {
    const f3: number = 3 * star[i]!;
    const a: number = faces[f3]!;
    const b: number = faces[f3 + 1]!;
    const c: number = faces[f3 + 2]!;
    if (a === vertex) next.set(b, c);
    else if (b === vertex) next.set(c, a);
    else next.set(a, b);
  }
  if (next.size !== m) return null;
  const ring: number[] = [];
  for (
    let v: number | undefined = next.keys().next().value;
    v !== undefined && ring.length < m;
    v = next.get(v)
  ) {
    ring.push(v);
    if (next.get(v) === ring[0])
      return ring.length === m ? ring : null;
  }
  return null;
}

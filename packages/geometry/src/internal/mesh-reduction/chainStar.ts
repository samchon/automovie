import { SMALL_STAR_LIMIT } from "./SMALL_STAR_LIMIT";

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
  scratch?: Int32Array,
): number[] | null {
  const m: number = star.length;
  if (m === 0) return null;
  if (m <= SMALL_STAR_LIMIT) {
    const links: Int32Array = scratch ?? new Int32Array(2 * SMALL_STAR_LIMIT);
    for (let i: number = 0; i < m; ++i) {
      const f3: number = 3 * star[i]!;
      const a: number = faces[f3]!;
      const b: number = faces[f3 + 1]!;
      const c: number = faces[f3 + 2]!;
      if (a === vertex) {
        links[i] = b;
        links[SMALL_STAR_LIMIT + i] = c;
      } else if (b === vertex) {
        links[i] = c;
        links[SMALL_STAR_LIMIT + i] = a;
      } else {
        links[i] = a;
        links[SMALL_STAR_LIMIT + i] = b;
      }
    }
    const start: number = links[0]!;
    const ring: number[] = [start];
    let cur: number = links[SMALL_STAR_LIMIT]!;
    let used: number = 1;
    while (ring.length < m) {
      if (cur === start) return null;
      let found: number = -1;
      for (let i: number = 1; i < m; ++i) {
        if ((used & (1 << i)) === 0 && links[i] === cur) {
          found = i;
          break;
        }
      }
      if (found < 0) return null;
      used |= 1 << found;
      ring.push(cur);
      cur = links[SMALL_STAR_LIMIT + found]!;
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

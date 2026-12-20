import type { IAutoMovieSubdivisionStencilTable } from "@automovie/interface";

import type { IHumanCage } from "./IHumanCage";

// The torso's tape runs around the finished wall, including the two
// breast panels. Keep the source face restriction so an arm crossing
// the same horizontal plane cannot enter the tape. Heights are fixed
// during transverse edits, hence the cut's edge fractions are fixed too.
export function cutHumanCageTape(
  cage: IHumanCage,
  table: IAutoMovieSubdivisionStencilTable,
  heights: Float64Array,
  y: number,
  selected: Set<number>,
): () => [number, number][] {
  const links: Map<number, number[]> = new Map();
  const samples: Map<number, [number, number, number]> = new Map();
  const count: number = table.refinedVertexCount;
  // A stencil may move an exactly level sample by the roundoff of one
  // multiply and add per weight. Preserve the vertex identity at such a cut.
  function level(id: number): number {
    const h: number = heights[3 * id + 1]!;
    const terms: number = table.offsets[id + 1]! - table.offsets[id]!;
    return Math.abs(h - y) <= 2 * terms * Number.EPSILON * Math.max(Math.abs(h), Math.abs(y)) ? y : h;
  }
  function connect(a: number, b: number): void {
    const list: number[] = links.get(a) ?? [];
    list.push(b);
    links.set(a, list);
  }
  const indices: Int32Array = table.triangles;
  for (const [f, face] of cage.faces.entries()) {
    if (!face.every((id) => {
      const owner: string = cage.vertices[id]!.owner;
      return owner === "trunk" || owner.startsWith("breast.");
    })) continue;
    // Four child quads and two triangles per child.
    for (let t = 24 * f; t < 24 * (f + 1); t += 3) {
      let first: number | undefined;
      for (let k = 0; k < 3; ++k) {
        const a: number = indices[t + k]!;
        const b: number = indices[t + (k + 1) % 3]!;
        const ha: number = level(a);
        const hb: number = level(b);
        if ((ha < y) === (hb < y)) continue;
        const key: number = ha === y ? a : hb === y ? b : count + Math.min(a, b) * count + Math.max(a, b);
        if (!samples.has(key)) samples.set(key, [a, b, (y - ha) / (hb - ha)]);
        if (first === undefined) first = key;
        else if (first !== key) {
          connect(first, key);
          connect(key, first);
        }
      }
    }
  }
  const loop: [number, number, number][] = [];
  const start: number | undefined = links.keys().next().value;
  if (start === undefined) throw new RangeError(`Missing torso section at ${y} mm`);
  let previous: number | undefined;
  let current: number = start;
  do {
    const pair: number[] = links.get(current)!;
    if (pair.length !== 2 || loop.length >= links.size) throw new RangeError(`Open torso tape at ${y} mm`);
    const entry: [number, number, number] = samples.get(current)!;
    loop.push(entry);
    selected.add(entry[0]);
    selected.add(entry[1]);
    const next: number = pair[0] === previous ? pair[1]! : pair[0]!;
    previous = current;
    current = next;
  } while (current !== start);
  if (loop.length !== links.size) throw new RangeError(`Multiple torso contours at ${y} mm`);
  return () => loop.map(([a, b, t]) => [
    heights[3 * a]! + t * (heights[3 * b]! - heights[3 * a]!),
    heights[3 * a + 2]! + t * (heights[3 * b + 2]! - heights[3 * a + 2]!),
  ]);
}

import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanCage } from "./IHumanCage";
import { blendHumanCageVertex } from "./blendHumanCageVertex";

// Join neighbouring medial arcs with a rectangular web. Two 16-edge
// thighs give an outer 28-cycle around a 2x4 saddle. Four or five 8-edge
// roots give 26 or 32 outer edges with a 1x2 web between each pair.
export function branchHumanCage(
  cage: IHumanCage,
  roots: number[][],
  saddle: boolean,
  perineum?: { readonly x: number; readonly y: number },
): number[] {
  const span: number = saddle ? 4 : 2;
  const links: Map<number, Set<number>> = new Map();
  function link(a: number, b: number): void {
    const neighbours: Set<number> = links.get(a) ?? new Set();
    if (neighbours.has(b)) neighbours.delete(b);
    else neighbours.add(b);
    links.set(a, neighbours);
  }
  function border(face: number[]): void {
    for (let i = 0; i < face.length; ++i) {
      const a: number = face[i]!;
      const b: number = face[(i + 1) % face.length]!;
      link(a, b);
      link(b, a);
    }
  }
  function distance(a: number, b: number): number {
    return V.distance(cage.vertices[a]!.point, cage.vertices[b]!.point);
  }
  function arc(root: number[], other: number[]): number[] {
    const centre: AutoMovieVector3Tuple = [0, 0, 0];
    for (const id of other)
      for (let axis = 0; axis < 3; ++axis)
        centre[axis] = centre[axis]! + cage.vertices[id]!.point[axis]! / other.length;
    let best: number = Infinity;
    let start: number = 0;
    for (let i = 0; i < root.length; ++i) {
      let sum: number = 0;
      for (let k = 0; k <= span; ++k)
        sum += V.distance(centre, cage.vertices[root[(i + k) % root.length]!]!.point);
      if (sum < best) {
        start = i;
        best = sum;
      }
    }
    return Array.from({ length: span + 1 }, (_, i) => root[(start + i) % root.length]!);
  }
  for (const root of roots) border(root);
  for (let i = 1; i < roots.length; ++i) {
    const a: number[] = arc(roots[i - 1]!, roots[i]!);
    const b: number[] = arc(roots[i]!, roots[i - 1]!);
    if (distance(a[0]!, b[0]!) + distance(a[span]!, b[span]!) >
        distance(a[0]!, b[span]!) + distance(a[span]!, b[0]!)) b.reverse();
    const rows: number[][] = [a];
    if (saddle)
      rows.push(a.map((id, k) => {
        const mid = blendHumanCageVertex(cage.vertices[id]!, cage.vertices[b[k]!]!, 1 / 2);
        if (perineum && perineum.y > mid.point[1]) {
          // Lift the medial crotch saddle to the actual perineum height and
          // tuck the anterior pubic and posterior gluteal-cleft edges inward
          // so the pelvis bridge does not span a flat low-crotch shelf.
          const edge: boolean = k === 0 || k === span;
          const lift: number = (edge ? 0.85 : 1) * (perineum.y - mid.point[1]);
          const tuck: number = edge ? 0.45 * (perineum.x - mid.point[0]) : 0;
          mid.point[0] += tuck;
          mid.point[1] += lift;
        }
        return cage.vertices.push(mid) - 1;
      }));
    rows.push(b);
    for (let r = 1; r < rows.length; ++r)
      for (let j = 0; j < span; ++j) {
        const face: number[] = [rows[r - 1]![j]!, rows[r]![j]!, rows[r]![j + 1]!, rows[r - 1]![j + 1]!];
        cage.faces.push(face);
        border(face);
      }
  }
  const boundary: number[] = [];
  for (const [id, neighbours] of links) {
    if (!neighbours.size) continue;
    if (neighbours.size !== 2) throw new RangeError("Overlapping anatomical webs");
    if (boundary.length === 0) boundary.push(id);
  }
  for (;;) {
    const neighbours: Set<number> = links.get(boundary.at(-1)!)!;
    const next: number = [...neighbours].find((v) => v !== boundary.at(-2))!;
    if (next === boundary[0]) break;
    if (boundary.length >= links.size) throw new RangeError("Unclosed branch perimeter");
    boundary.push(next);
  }
  if (boundary.length !== [...links.values()].filter((set) => set.size).length)
    throw new RangeError("Disconnected branch perimeter");
  return boundary;
}

import type { INeighbour } from "./INeighbour";
import type { IPieceTally } from "./IPieceTally";

/*
 * Whether a manifold piece's triangles can be flipped so every two-triangle
 * edge is traversed oppositely: a breadth-first two-colouring in which a
 * triangle keeps its neighbour's flip across an edge they traverse oppositely
 * and takes the other flip across one they traverse alike.
 */
export function orientableOf(tally: IPieceTally): boolean {
  const neighbours: Map<number, INeighbour[]> = new Map();
  function link(here: number, other: number, alike: boolean): void {
    const list: INeighbour[] = neighbours.get(here) ?? [];
    list.push({ other, alike });
    neighbours.set(here, list);
  }
  for (const edge of tally.edges) {
    if (edge.uses.length !== 2) continue;
    const alike: boolean = edge.forward[0] === edge.forward[1];
    link(edge.uses[0]!, edge.uses[1]!, alike);
    link(edge.uses[1]!, edge.uses[0]!, alike);
  }
  const flip: Map<number, boolean> = new Map([[tally.firstTriangle, false]]);
  const queue: number[] = [tally.firstTriangle];
  for (let head: number = 0; head < queue.length; ++head) {
    const triangle: number = queue[head]!;
    const flipped: boolean = flip.get(triangle) === true;
    for (const { other, alike } of neighbours.get(triangle) ?? []) {
      const wanted: boolean = flipped !== alike;
      const known: boolean | undefined = flip.get(other);
      if (known === undefined) {
        flip.set(other, wanted);
        queue.push(other);
      } else if (known !== wanted) return false;
    }
  }
  return true;
}

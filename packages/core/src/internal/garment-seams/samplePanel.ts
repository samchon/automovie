import type {
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ISewingEdge } from "./ISewingEdge";
import type { ISewingMesh } from "./ISewingMesh";
import { snapSewingStation } from "./snapSewingStation";

/** Share successive edge endpoints, retaining both edge station lookups. */
export function samplePanel(
  panel: IAutoMovieGarmentPanel,
  edges: Map<string, ISewingEdge>,
  mesh: ISewingMesh,
): number[][] {
  const first: number = mesh.flat.length;
  for (const edge of edges.values()) {
    const { source, fractions, stations } = edge;
    const sorted: number[] = [...stations.keys()].sort(
      (a: number, b: number): number => a - b,
    );
    let j: number = 1;
    for (const at of sorted) {
      const index: number = mesh.flat.length;
      stations.set(at, index);
      if (at === 1) break;
      while (j < fractions.length - 1 && fractions[j]! < at) ++j;
      const a: IAutoMovieVector2 = source.points[j - 1]!;
      const b: IAutoMovieVector2 = source.points[j]!;
      const t: number = (at -
        fractions[j -
        1]!) /
        (fractions[j]! -
        fractions[j -
        1]!);
      mesh.flat.push(
        t === 1
          ? b
          : {
              x: a.x + t * (b.x - a.x),
              y: a.y + t * (b.y - a.y),
            },
      );
      mesh.panels.push(panel.id);
      if (source.opening !== undefined)
        mesh.openings.set(index, source.opening);
    }
    if (edge.index === edge.count - 1) stations.set(1, first);
  }
  // Cut the triangulation along the two legs, then put the fold back with
  // the identical apex and mouth vertices. No wedge of cloth disappears.
  const boundary: number[] = Array.from(
    { length: mesh.flat.length - first },
    (_: unknown, i: number): number => first + i,
  );
  const pieces: number[][] = [boundary];
  for (const dart of panel.darts ?? []) {
    const { stations, fractions } = edges.get(dart.edge)!;
    const lo: number = boundary.indexOf(
      stations.get(snapSewingStation(fractions, dart.from))!,
    );
    const end: number = stations.get(snapSewingStation(fractions, dart.to))!;
    const hi: number = end === first ? boundary.length : boundary.indexOf(end);
    if (lo < 0 || hi <= lo) return [];
    const apex: number = mesh.flat.length;
    mesh.flat.push(dart.apex);
    mesh.panels.push(panel.id);
    pieces.push([...boundary.slice(lo, hi), end, apex]);
    boundary.splice(lo + 1, hi - lo - 1, apex);
  }
  return pieces;
}

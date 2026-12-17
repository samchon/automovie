import type {
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentStitch,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ISewingEdge } from "./ISewingEdge";
import type { ISewingMesh } from "./ISewingMesh";
import { divideStitchRun } from "./divideStitchRun";
import { pointOfSewingEdge } from "./pointOfSewingEdge";
import { snapSewingStation } from "./snapSewingStation";

/**
 * Share successive edge endpoints, retaining both edge station lookups, and cut
 * each dart out of the outline.
 *
 * GarmentCode d449629979, `pygarment/garmentcode/panel.py`, `Panel.add_dart`:
 * the dart's two legs replace its piece of the edge and are stitched to each
 * other. The cloth between them stays in the garment as a fold behind the
 * surface, so its triangles still carry mass.
 *
 * @returns The outline, or null when dart mouths overlap. Each dart adds its
 *   stitch, from the mouth to the apex.
 */
export function samplePanel(
  panel: IAutoMovieGarmentPanel,
  edges: Map<string, ISewingEdge>,
  mesh: ISewingMesh,
  stitches: IAutoMovieGarmentStitch[],
  spacing: number,
): number[] | null {
  const first: number = mesh.flat.length;
  const mouths: { edge: ISewingEdge; from: number; to: number }[] =
    (panel.darts ?? []).map((dart) => {
      const edge: ISewingEdge = edges.get(dart.edge)!;
      return {
        edge,
        from: snapSewingStation(edge.fractions, dart.from),
        to: snapSewingStation(edge.fractions, dart.to),
      };
    });
  const boundary: number[] = [];
  function add(point: IAutoMovieVector2): number {
    mesh.panels.push(panel.id);
    return mesh.flat.push(point) - 1;
  }
  for (const edge of edges.values()) {
    const { source, stations } = edge;
    const sorted: number[] = [...stations.keys()].sort(
      (a: number, b: number): number => a - b,
    );
    const cuts = mouths.filter((mouth) => mouth.edge === edge);
    for (const at of sorted) {
      if (cuts.some(({ from, to }) => from < at && at < to)) continue;
      stations.set(at, mesh.flat.length);
      if (at === 1) break;
      const index: number = add(pointOfSewingEdge(edge, at));
      boundary.push(index);
      // The outline leaves the opening along the dart's leg.
      if (source.opening !== undefined && !cuts.some(({ from }) => from === at))
        mesh.openings.set(index, source.opening);
    }
    if (edge.index === edge.count - 1) stations.set(1, first);
  }
  for (const [i, { edge, from, to }] of mouths.entries()) {
    const left: number = edge.stations.get(from)!;
    const right: number = edge.stations.get(to)!;
    const lo: number = boundary.indexOf(left);
    const hi: number = right === first ? boundary.length : boundary.indexOf(right);
    if (lo < 0 || hi !== lo + 1) return null;
    const tip: IAutoMovieVector2 = panel.darts![i]!.apex;
    const start: IAutoMovieVector2 = mesh.flat[left]!;
    const steps: number[] = divideStitchRun(
      0, 1, Math.hypot(tip.x - start.x, tip.y - start.y), spacing,
    );
    const leg = (p: IAutoMovieVector2): number[] => steps.map((t) =>
      add({ x: p.x + t * (tip.x - p.x), y: p.y + t * (tip.y - p.y) }));
    const a: number[] = [left, ...leg(start)];
    const b: number[] = [right, ...leg(mesh.flat[right]!)];
    const apex: number = add(tip);
    for (let k: number = 1; k < a.length; ++k)
      mesh.folds.push(
        a[k - 1]!, b[k - 1]!, b[k]!,
        a[k - 1]!, b[k]!, a[k]!,
      );
    mesh.folds.push(a.at(-1)!, b.at(-1)!, apex);
    boundary.splice(lo + 1, 0, ...a.slice(1), apex, ...b.slice(1).reverse());
    stitches.push({
      id: `${panel.id}.${edge.source.id}.dart${i}`,
      a: [...a, apex],
      b: [...b, apex],
      notches: [...a, apex].map(() => null),
    });
  }
  return boundary;
}

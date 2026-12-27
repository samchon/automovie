import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentFinish,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSeam,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { cutEdges } from "./cutEdges";

/**
 * Count the cloths that lie on each other at each draw vertex.
 *
 * A turned edge has its allowance to turn, once for each cloth besides the outer one, so
 * its plies reach in by an equal share of it. A seam is pressed open, so the allowance of
 * each piece lies on that piece once.
 *
 * @returns Null where every vertex has one cloth.
 */
export function cutPlies(
  pieces: readonly IAutoMovieGarmentPanel[],
  finishes: readonly IAutoMovieGarmentFinish[],
  seams: readonly IAutoMovieGarmentSeam[],
  overlays: readonly Pick<IAutoMovieGarmentCut.IOverlay, "id" | "runs">[],
  flat: readonly IAutoMovieVector2[],
  panels: readonly string[],
  near: number,
): number[] | null {
  /** The turned edges of each piece, the thickest first. */
  const turned: Map<string, ITurnedEdge[]> = new Map();
  const pushEdge = (
    panel: string,
    points: readonly IAutoMovieVector2[],
    reach: number,
    plies: number,
  ): void => {
    let minX: number = Infinity;
    let minY: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    for (const pt of points) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
    const row: ITurnedEdge[] = turned.get(panel) ?? [];
    turned.set(panel, row);
    row.push({
      points,
      reach,
      reach2: reach * reach,
      plies,
      minX: minX - reach,
      minY: minY - reach,
      maxX: maxX + reach,
      maxY: maxY + reach,
    });
  };
  for (
    const { opening, plies } of
    [...finishes].sort((a, b) => b.plies - a.plies)
  ) {
    if (plies === 1) continue;
    const sewn = overlays.find(({ id }) => id === opening);
    const belongs = (panel: string, edge: IAutoMovieGarmentEdge): boolean =>
      sewn
        ? sewn.runs.some((run) => run.panel === panel && run.edge === edge.id)
        : edge.opening === opening;
    for (const piece of pieces)
      for (const edge of cutEdges(piece)) if (belongs(piece.id, edge)) {
        pushEdge(
          piece.id,
          edge.points,
          edge.allowance / (plies - 1) + 2 * near,
          plies,
        );
      }
  }
  for (const { a, b } of seams) for (const { panel, edge: run } of [...a, ...b]) {
    const piece = pieces.find(({ id }) => id === panel);
    const edge = piece && cutEdges(piece).find(({ id }) => id === run);
    if (!edge?.allowance) continue;
    pushEdge(panel, edge.points, edge.allowance + 2 * near, 2);
  }
  const whole: ReadonlyMap<string, number> = new Map(
    pieces.map(({ id, plies }) => [id, plies ?? 1]),
  );
  if (!turned.size && [...whole.values()].every((plies) => plies === 1))
    return null;
  const result: number[] = new Array<number>(flat.length);
  for (let i: number = 0; i < flat.length; ++i) {
    const panel: string = panels[i]!;
    const base: number = whole.get(panel)!;
    const edges: readonly ITurnedEdge[] | undefined = turned.get(panel);
    let hit: number = 1;
    if (edges !== undefined) {
      const point: IAutoMovieVector2 = flat[i]!;
      for (let e: number = 0; e < edges.length; ++e) {
        const edge: ITurnedEdge = edges[e]!;
        if (edge.plies <= base) continue;
        if (lies(point, edge)) {
          hit = edge.plies;
          break;
        }
      }
    }
    result[i] = base > hit ? base : hit;
  }
  return result;
}

interface ITurnedEdge {
  readonly points: readonly IAutoMovieVector2[];
  readonly reach: number;
  readonly reach2: number;
  readonly plies: number;
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

/** Whether a point lies within a reach of a polyline edge, with 2D AABB and squared-distance rejection. */
function lies(p: IAutoMovieVector2, edge: ITurnedEdge): boolean {
  const px: number = p.x;
  const py: number = p.y;
  if (px < edge.minX || px > edge.maxX || py < edge.minY || py > edge.maxY)
    return false;
  const { points, reach, reach2 } = edge;
  for (let i: number = 0; i + 1 < points.length; ++i) {
    const a: IAutoMovieVector2 = points[i]!;
    const b: IAutoMovieVector2 = points[i + 1]!;
    const sMinX: number = a.x < b.x ? a.x : b.x;
    const sMaxX: number = a.x > b.x ? a.x : b.x;
    if (px < sMinX - reach || px > sMaxX + reach) continue;
    const sMinY: number = a.y < b.y ? a.y : b.y;
    const sMaxY: number = a.y > b.y ? a.y : b.y;
    if (py < sMinY - reach || py > sMaxY + reach) continue;
    const x: number = b.x - a.x;
    const y: number = b.y - a.y;
    const len2: number = x * x + y * y;
    const rawT: number = len2 > 0
      ? ((px - a.x) * x + (py - a.y) * y) / len2
      : 0;
    const t: number = rawT <= 0 ? 0 : rawT >= 1 ? 1 : rawT;
    const dx: number = px - a.x - t * x;
    const dy: number = py - a.y - t * y;
    const d2: number = dx * dx + dy * dy;
    if (d2 > 1e-200 && d2 < 1e200 && reach2 > 1e-200 && reach2 < 1e200) {
      if (d2 <= reach2) return true;
    } else if (hypotBinary64(dx, dy) <= reach) {
      return true;
    }
  }
  return false;
}

import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentFinish,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSeam,
  IAutoMovieVector2,
} from "@automovie/interface";

import { cutEdges } from "./cutEdges";
import { hypotBinary64 } from "../binary64/binary64Operations";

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
  const turned: Map<string, { points: readonly IAutoMovieVector2[]; reach: number; plies: number }[]> = new Map();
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
        const row = turned.get(piece.id) ?? [];
        turned.set(piece.id, row);
        row.push({
          points: edge.points,
          reach: edge.allowance / (plies - 1) + 2 * near,
          plies,
        });
      }
  }
  for (const { a, b } of seams) for (const { panel, edge: run } of [...a, ...b]) {
    const piece = pieces.find(({ id }) => id === panel);
    const edge = piece && cutEdges(piece).find(({ id }) => id === run);
    if (!edge?.allowance) continue;
    const row = turned.get(panel) ?? [];
    turned.set(panel, row);
    row.push({
      points: edge.points,
      reach: edge.allowance + 2 * near,
      plies: 2,
    });
  }
  const whole: ReadonlyMap<string, number> = new Map(
    pieces.map(({ id, plies }) => [id, plies ?? 1]),
  );
  if (!turned.size && [...whole.values()].every((plies) => plies === 1))
    return null;
  return flat.map((point, i) =>
    Math.max(
      whole.get(panels[i]!)!,
      turned.get(panels[i]!)?.find(({ points, reach }) => lies(point, points, reach))?.plies ?? 1,
    ),
  );
}

/** Whether a point lies within a reach of a line. */
function lies(
  p: IAutoMovieVector2,
  line: readonly IAutoMovieVector2[],
  reach: number,
): boolean {
  return line.slice(1).some((b, i) => {
    const a: IAutoMovieVector2 = line[i]!;
    const [x, y]: [number, number] = [b.x - a.x, b.y - a.y];
    const t: number = Math.max(
      0,
      Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y)),
    );
    return hypotBinary64(p.x - a.x - t * x, p.y - a.y - t * y) <= reach;
  });
}

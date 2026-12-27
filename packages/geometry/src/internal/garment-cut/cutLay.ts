import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { placeInRing } from "../planar-outline/placeInRing";
import type { ICutRun } from "./ICutRun";
import type { ICutStitch } from "./ICutStitch";
import { cutCross } from "./cutCross";
import { cutEdges } from "./cutEdges";
import { cutGaps } from "./cutGaps";
import { cutHoles } from "./cutHoles";
import { cutLegs } from "./cutLegs";
import { cutMark } from "./cutMark";
import { cutMarks } from "./cutMarks";
import { cutNearest } from "./cutNearest";
import { cutPairs } from "./cutPairs";
import { cutRun } from "./cutRun";
import { cutSide } from "./cutSide";
import { cutStation } from "./cutStation";

/**
 * Match the runs of an overlay to the line below them.
 *
 * The line counts only the cloth it crosses. A sewn-out dart leaves none, so the
 * line continues from one leg of the dart to the other. An opening leaves none either, so
 * the line goes on beyond it. Its stations on the stitch loop or on a lip become stations
 * there, before a seam is matched.
 *
 * @param runs Runs of every piece, which receive the stations.
 * @returns The pairs from top to below, and each stretch of the line with the
 *   station at each of its points.
 */
export function cutLay(
  { id, runs: sewn, points }: Pick<IAutoMovieGarmentCut.IOverlay, "id" | "runs" | "points">,
  panel: IAutoMovieGarmentPanel,
  runs: ReadonlyMap<string, Map<string, ICutRun>>,
  near: number,
): { pairs: ICutStitch; lines: { points: IAutoMovieVector2[]; stations: { index: number }[] }[] } {
  const owner: string = `Overlay ${id}`;
  const loop: Map<string, ICutRun> = runs.get(panel.id)!;
  const { points: line, marks } = cutMarks(owner, points, panel, near);
  for (const [run, shares] of marks)
    for (const share of shares) cutMark(loop.get(run)!, share);

  const mouths: IAutoMovieVector2[][] = [...cutHoles(panel), ...cutGaps(panel)];
  const legs: (readonly IAutoMovieVector2[])[] = [
    ...(panel.darts ?? []).flatMap((dart) => cutLegs(panel.edges, dart)), ...(panel.innerDarts ?? []).flatMap((
      dart,
    ) => dart.legs), ...(panel.openings ?? []).flatMap(({ lips }) => lips),
  ].map((leg) => leg.points);
  const stretches: IAutoMovieVector2[][] = [];
  let open: IAutoMovieVector2[] | null = null;
  for (let i: number = 1; i < line.length; ++i) {
    const a: IAutoMovieVector2 = line[i - 1]!;
    const b: IAutoMovieVector2 = line[i]!;
    const at = (t: number): IAutoMovieVector2 =>
      t === 0
        ? a
        : t === 1
          ? b
          : { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    const stops: number[] = [0, ...cutCross(a, b, legs, near), 1];
    for (let j: number = 1; j < stops.length; ++j) {
      const from: number = stops[j - 1]!;
      const to: number = stops[j]!;
      if ((to -
        from) * hypotBinary64(b.x - a.x, b.y - a.y) <= 2 * near)
        continue;
      if (mouths.some((ring) => placeInRing(at((from + to) / 2), ring) > 0)) {
        open = null;
        continue;
      }
      if (!open) stretches.push(open = [at(from)]);
      open.push(at(to));
    }
  }
  if (!stretches.length) throw new RangeError(`${owner} has no cloth below it`);

  const below: Map<string, ICutRun> = new Map(
    stretches.map((points, i): [string, ICutRun] => {
      const edge: IAutoMovieGarmentEdge = {
        id: `${id}.${i}`,
        points,
        allowance: 0,
      };
      return [
        edge.id,
        cutRun(
          { id: panel.id, grain: panel.grain, edges: [edge] },
          edge,
          near,
          loop.values().next().value!.spacing,
        ),
      ];
    }),
  );
  const pairs: ICutStitch = cutPairs(
    id,
    cutSide(sewn, runs),
    cutSide(
      [...below.keys()].map((edge) => ({
        panel: panel.id,
        edge,
        from: 0,
        to: 1,
      })),
      new Map([[panel.id, below]]),
    ),
    true,
  );
  return {
    pairs,
    lines: Array.from(below.values(), ({ edge, length, stations }) => {
      const order: number[] = [...stations.keys()].sort(
        (s: number, t: number): number => s - t,
      );
      return {
        stations: order.map((t) => stations.get(t)!),
        points: order.map((t): IAutoMovieVector2 => {
          const point: IAutoMovieVector2 = t === 0
            ? edge.points[0]!
            : t === 1
              ? edge.points[edge.points.length - 1]!
              : cutStation(edge.points, t * length);
          const { gap, run, share, place } = cutNearest(
            { edges: cutEdges(panel) },
            point,
            near,
          );
          if (gap > 2 * near) return point;
          cutMark(loop.get(run)!, share);
          return place;
        }),
      };
    }),
  };
}

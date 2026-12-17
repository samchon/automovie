import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { CLIP_EPSILON } from "../../primitive-meshing/CLIP_EPSILON";
import { clipConvexInterval } from "../../segment-geometry/clipConvexInterval";
import type { ITerrainArea } from "./ITerrainArea";
import type { ITerrainPathRun } from "./ITerrainPathRun";

/**
 * Whether a leg is the first or the last of its path and enters an area once, at
 * the path's own end.
 *
 * The stretches of the centre line in the area's convex pieces follow each other
 * without a gap from that end.
 *
 * @param run The centre line.
 * @param leg The leg's index.
 * @param area The area.
 */
export function endTerrainRouteInside(
  run: ITerrainPathRun,
  leg: number,
  area: ITerrainArea,
): boolean {
  const last: number = run.lengths.length - 1;
  const [start, end]: IAutoMoviePlanarPoint[] = [leg, leg + 1].map(
    (at: number): IAutoMoviePlanarPoint => ({
      x: run.points[at]!.x,
      y: run.points[at]!.z,
    }),
  );
  // A path of one leg may end inside at either of its ends.
  return (
    (leg === 0 && entersOnce(start!, end!)) ||
    (leg === last && entersOnce(end!, start!))
  );

  function entersOnce(
    inner: IAutoMoviePlanarPoint,
    outer: IAutoMoviePlanarPoint,
  ): boolean {
    const gap: number = CLIP_EPSILON / run.lengths[leg]!;
    const stretches: [number, number][] = area.pieces
      .flatMap((piece: readonly IAutoMoviePlanarPoint[]): [number, number][] => {
        const stretch: [number, number] | undefined = clipConvexInterval(
          piece.map(
            (
              from: IAutoMoviePlanarPoint,
              i: number,
            ): ((point: IAutoMoviePlanarPoint) => number) => {
              const to: IAutoMoviePlanarPoint = piece[(i + 1) % piece.length]!;
              return (point: IAutoMoviePlanarPoint): number =>
                (to.x - from.x) * (point.y - from.y) -
                (to.y - from.y) * (point.x - from.x);
            },
          ),
          inner,
          outer,
        );
        return stretch === undefined ? [] : [stretch];
      })
      .sort((a: [number, number], b: [number, number]): number => a[0] - b[0]);
    if (stretches.length === 0 || stretches[0]![0] > gap) return false;
    let reached: number = 0;
    for (const [from, to] of stretches) {
      if (from > reached + gap) return false;
      reached = Math.max(reached, to);
    }
    return reached < 1;
  }
}

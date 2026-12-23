import type {
  AutoMoviePlanarRegionRule,
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion,
  IAutoMovieProfilePoint,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  roundMotionKeyFraction,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { flatDoubledArea } from "../planar-area/flatDoubledArea";
import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { planarRounding } from "../planar-area/planarRounding";
import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import type { IRegionEdge } from "./IRegionEdge";
import type { IRegionPoint } from "./IRegionPoint";
import { joinCloseCorners } from "./joinCloseCorners";
import { planarRegionFailure } from "./planarRegionFailure";
import { regionPoint } from "./regionPoint";
import { regionTurn } from "./regionTurn";
import { selectRegionEdges } from "./selectRegionEdges";
import { splitRegionEdges } from "./splitRegionEdges";
import { traceRegionRings } from "./traceRegionRings";

/**
 * Join, intersect or subtract two groups of planar regions.
 *
 * The regions of one group may overlap, touch along an edge or lie inside each
 * other; a group covers what any of its regions covers. Their boundaries are
 * split where they meet, with exact arithmetic, each piece is kept when exactly
 * one of its sides belongs to the result, and the kept pieces are walked into
 * rings. A corner is rounded once, on the way out.
 *
 * Returns separate regions that a triangulation or an extrusion takes, none
 * when nothing is left. A result that hangs together in one corner only has no
 * width there and is refused.
 */
export function combinePlanarRegions(
  first: readonly IAutoMoviePlanarRegion[],
  second: readonly IAutoMoviePlanarRegion[],
  rule: AutoMoviePlanarRegionRule,
): IAutoMovieResult<IAutoMoviePlanarRegion[], IAutoMovieGeometryError, null> {
  for (const [name, group] of [
    ["first", first],
    ["second", second],
  ] as const)
    for (const [index, region] of group.entries()) {
      const failure = planarRegionFailure(region, `${name}[${index}]`);
      if (failure !== null) return failure;
    }
  const regions: readonly IAutoMoviePlanarRegion[] = [...first, ...second];
  const owners: number[] = [];
  const rings: (readonly IAutoMovieProfilePoint[])[] = [];
  for (const [index, region] of regions.entries())
    for (const ring of [region.outer, ...(region.holes ?? [])]) {
      owners.push(index);
      rings.push(ring);
    }
  const edges: IRegionEdge[] = joinCloseCorners(rings).flatMap(
    (ring: IAutoMovieProfilePoint[], index: number): IRegionEdge[] => {
      const corners: IRegionPoint[] = ring.map(
        ({ x, y }: IAutoMovieProfilePoint): IRegionPoint =>
          regionPoint(toMotionKeyFraction(x), toMotionKeyFraction(y)),
      );
      return corners.map(
        (from: IRegionPoint, at: number): IRegionEdge => ({
          from,
          to: corners[(at + 1) % corners.length]!,
          region: owners[index]!,
        }),
      );
    },
  );
  const covered = (inside: readonly boolean[]): boolean => {
    const one: boolean = inside.slice(0, first.length).includes(true);
    const two: boolean = inside.slice(first.length).includes(true);
    return rule === "union"
      ? one || two
      : rule === "intersection"
        ? one && two
        : one && !two;
  };
  const outers: { ring: IAutoMovieProfilePoint[]; area: number }[] = [];
  const holes: IAutoMovieProfilePoint[][] = [];
  for (const exact of traceRegionRings(
    selectRegionEdges(splitRegionEdges(edges), regions.length, covered),
  )) {
    const keys: Set<string> = new Set();
    for (const { x, y, key } of exact) {
      if (keys.has(key))
        return refuseGeometry(
          "mesh",
          "The combined region hangs together in one corner without width.",
          {
            value: { x: roundMotionKeyFraction(x), y: roundMotionKeyFraction(y) },
          },
        );
      keys.add(key);
    }
    const ring: IAutoMovieProfilePoint[] = [];
    for (const [index, point] of exact.entries()) {
      if (
        regionTurn(
          exact[(index + exact.length - 1) % exact.length]!,
          point,
          exact[(index + 1) % exact.length]!,
        ) === 0
      )
        continue;
      const corner: IAutoMovieProfilePoint = {
        x: roundMotionKeyFraction(point.x),
        y: roundMotionKeyFraction(point.y),
      };
      const last: IAutoMovieProfilePoint | undefined = ring.at(-1);
      if (last === undefined || apart(last, corner)) ring.push(corner);
    }
    while (ring.length > 1 && !apart(ring[0]!, ring.at(-1)!)) ring.pop();
    const area: number = measureDoubledPlanarArea(ring);
    if (ring.length < 3 || Math.abs(area) <= flatDoubledArea(ring, "x", "y"))
      continue;
    if (area > 0) outers.push({ ring, area });
    else holes.push(ring);
  }
  // A hole belongs to the smallest outer ring around it.
  outers.sort((a, b): number => a.area - b.area);
  const parts: IAutoMovieProfilePoint[][][] = outers.map(
    (): IAutoMovieProfilePoint[][] => [],
  );
  for (const hole of holes) {
    const owner: number = outers.findIndex(({ ring }): boolean =>
      pointInPlanarRing(hole[0]!, ring),
    );
    if (owner !== -1) parts[owner]!.push(hole);
  }
  const value: IAutoMoviePlanarRegion[] = outers.map(
    ({ ring }, index: number): IAutoMoviePlanarRegion => ({
      outer: ring,
      holes: parts[index]!,
    }),
  );
  for (const [index, region] of value.entries()) {
    const failure = planarRegionFailure(region, `combined[${index}]`);
    if (failure !== null) return failure;
  }
  return { success: true, value };
}

/** Whether two corners are two corners of a ring. */
function apart(a: IAutoMovieProfilePoint, b: IAutoMovieProfilePoint): boolean {
  return (
    Math.hypot(a.x - b.x, a.y - b.y) > planarRounding([a, b], "x", "y")
  );
}

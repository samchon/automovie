import type {
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import {
  roundMotionKeyFraction,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { flatDoubledArea } from "../planar-area/flatDoubledArea";
import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { planarRounding } from "../planar-area/planarRounding";
import { placeInRing } from "../planar-outline/placeInRing";
import type { IRegionCorner } from "./IRegionCorner";
import type { IRegionEdge } from "./IRegionEdge";
import type { IRegionPoint } from "./IRegionPoint";
import { admitRegionRings } from "./admitRegionRings";
import { joinCloseCorners } from "./joinCloseCorners";
import { regionPoint } from "./regionPoint";
import { regionTurn } from "./regionTurn";
import { selectRegionEdges } from "./selectRegionEdges";
import { splitRegionEdges } from "./splitRegionEdges";
import { traceRegionRings } from "./traceRegionRings";

/**
 * Bound the part of the plane that closed rings cover.
 *
 * Each ring belongs to one of `regions` regions, by its entry in `owners`.
 * `covered` gets how often the rings of each region wind around a place, and
 * says whether that place belongs to the part. The rings may cross themselves
 * and each other. They are split where they meet, with exact arithmetic, each
 * piece is kept when exactly one of its sides belongs to the part, and the kept
 * pieces are walked into rings. A corner is rounded once, on the way out.
 *
 * Returns separate regions that a triangulation or an extrusion takes, none
 * when nothing is covered. Parts that touch in a corner stay apart, and a hole
 * may touch another ring in one.
 */
export function boundCoveredRegions(
  rings: readonly (readonly IAutoMovieVector2[])[],
  owners: readonly number[],
  regions: number,
  covered: (windings: readonly number[]) => boolean,
  outAdmitted?: IRegionCorner[][][],
): IAutoMovieResult<IAutoMoviePlanarRegion[], IAutoMovieGeometryError, null> {
  const edges: IRegionEdge[] = joinCloseCorners(rings).flatMap(
    (ring: IAutoMovieVector2[], index: number): IRegionEdge[] => {
      const corners: IRegionPoint[] = ring.map(
        ({ x, y }: IAutoMovieVector2): IRegionPoint =>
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
  const outers: { ring: IAutoMovieVector2[]; area: number }[] = [];
  const holes: IAutoMovieVector2[][] = [];
  for (const exact of traceRegionRings(
    selectRegionEdges(splitRegionEdges(edges), regions, covered),
  ).flatMap(partRepeatedCorners)) {
    const ring: IAutoMovieVector2[] = [];
    for (const [index, point] of exact.entries()) {
      if (
        regionTurn(
          exact[(index + exact.length - 1) % exact.length]!,
          point,
          exact[(index + 1) % exact.length]!,
        ) === 0
      )
        continue;
      const corner: IAutoMovieVector2 = {
        x: roundMotionKeyFraction(point.x),
        y: roundMotionKeyFraction(point.y),
      };
      const last: IAutoMovieVector2 | undefined = ring.at(-1);
      if (last === undefined || apart(last, corner)) ring.push(corner);
    }
    while (ring.length > 1 && !apart(ring[0]!, ring.at(-1)!)) ring.pop();
    for (const piece of partPinchedRing(ring)) {
      const area: number = measureDoubledPlanarArea(piece);
      if (
        piece.length < 3 ||
        Math.abs(area) <= flatDoubledArea(piece, "x", "y")
      )
        continue;
      if (area > 0) outers.push({ ring: piece, area });
      else holes.push(piece);
    }
  }
  // A hole belongs to the smallest outer ring around it.
  outers.sort((a, b): number => a.area - b.area);
  const parts: IAutoMovieVector2[][][] = outers.map(
    (): IAutoMovieVector2[][] => [],
  );
  for (const hole of holes) {
    // The middle of a side, as a corner may stand on the outer ring.
    const [a, b]: IAutoMovieVector2[] = hole;
    const inside: IAutoMovieVector2 = {
      x: (a!.x + b!.x) / 2,
      y: (a!.y + b!.y) / 2,
    };
    const owner: number = outers.findIndex(({ ring }): boolean =>
      placeInRing(inside, ring) > 0,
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
    const admitted = admitRegionRings(region, `combined[${index}]`);
    if (!admitted.success) return admitted;
    outAdmitted?.push(admitted.value);
  }
  return { success: true, value };
}

/** Part a walk that comes back to a corner into rings that touch there. */
function partRepeatedCorners(walk: IRegionPoint[]): IRegionPoint[][] {
  const rings: IRegionPoint[][] = [];
  const open: IRegionPoint[] = [];
  for (const point of walk) {
    const at: number = open.findIndex(
      ({ key }: IRegionPoint): boolean => key === point.key,
    );
    if (at !== -1) rings.push(open.splice(at));
    open.push(point);
  }
  return [...rings, open];
}

/** Part a rounded ring that returns within rounding to an earlier corner into separate rings. */
function partPinchedRing(
  ring: readonly IAutoMovieVector2[],
): IAutoMovieVector2[][] {
  const rings: IAutoMovieVector2[][] = [];
  const open: IAutoMovieVector2[] = [];
  for (const corner of ring) {
    const at: number = open.findIndex(
      (prior: IAutoMovieVector2): boolean => !apart(prior, corner),
    );
    if (at !== -1) rings.push(open.splice(at));
    open.push(corner);
  }
  return [...rings, open];
}

/** Whether two corners are two corners of a ring. */
function apart(a: IAutoMovieVector2, b: IAutoMovieVector2): boolean {
  const x: number = a.x - b.x;
  const y: number = a.y - b.y;
  return Math.sqrt(x * x + y * y) > planarRounding([a, b], "x", "y");
}

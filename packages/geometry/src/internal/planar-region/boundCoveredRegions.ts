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
 * when nothing is covered. A part that hangs together in one corner only has no
 * width there and is refused.
 */
export function boundCoveredRegions(
  rings: readonly (readonly IAutoMovieVector2[])[],
  owners: readonly number[],
  regions: number,
  covered: (windings: readonly number[]) => boolean,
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
    const area: number = measureDoubledPlanarArea(ring);
    if (ring.length < 3 || Math.abs(area) <= flatDoubledArea(ring, "x", "y"))
      continue;
    if (area > 0) outers.push({ ring, area });
    else holes.push(ring);
  }
  // A hole belongs to the smallest outer ring around it.
  outers.sort((a, b): number => a.area - b.area);
  const parts: IAutoMovieVector2[][][] = outers.map(
    (): IAutoMovieVector2[][] => [],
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
function apart(a: IAutoMovieVector2, b: IAutoMovieVector2): boolean {
  const x: number = a.x - b.x;
  const y: number = a.y - b.y;
  return Math.sqrt(x * x + y * y) > planarRounding([a, b], "x", "y");
}

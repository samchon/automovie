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
import { placeInRing } from "../planar-outline/placeInRing";
import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";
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
  const outers: {
    ring: IAutoMovieVector2[];
    area: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  }[] = [];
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
      if (area > 0) {
        let minX: number = Infinity;
        let maxX: number = -Infinity;
        let minY: number = Infinity;
        let maxY: number = -Infinity;
        for (let k: number = 0; k < piece.length; ++k) {
          const p: IAutoMovieVector2 = piece[k]!;
          if (p.x < minX) minX = p.x;
          if (p.x > maxX) maxX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.y > maxY) maxY = p.y;
        }
        outers.push({ ring: piece, area, minX, maxX, minY, maxY });
      } else holes.push(piece);
    }
  }
  // A hole belongs to the smallest outer ring around it.
  outers.sort((a, b): number => a.area - b.area);
  const parts: IAutoMovieVector2[][][] = outers.map(
    (): IAutoMovieVector2[][] => [],
  );
  for (const hole of holes) {
    // The middle of a side, as a corner may stand on the outer ring.
    const a: IAutoMovieVector2 = hole[0]!;
    const b: IAutoMovieVector2 = hole[1]!;
    const ix: number = (a.x + b.x) / 2;
    const iy: number = (a.y + b.y) / 2;
    const inside: IAutoMovieVector2 = { x: ix, y: iy };
    for (let o: number = 0; o < outers.length; ++o) {
      const cand = outers[o]!;
      if (ix < cand.minX || ix > cand.maxX || iy < cand.minY || iy > cand.maxY)
        continue;
      if (placeInRing(inside, cand.ring) > 0) {
        parts[o]!.push(hole);
        break;
      }
    }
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
  const indexByKey: Map<string, number> = new Map();
  for (let i: number = 0; i < walk.length; ++i) {
    const point: IRegionPoint = walk[i]!;
    const at: number | undefined = indexByKey.get(point.key);
    if (at !== undefined) {
      const closed: IRegionPoint[] = open.splice(at);
      for (let k: number = 0; k < closed.length; ++k)
        indexByKey.delete(closed[k]!.key);
      rings.push(closed);
    }
    indexByKey.set(point.key, open.length);
    open.push(point);
  }
  rings.push(open);
  return rings;
}

const PINCH_CELL_OFFSET: number = 16777216;
const PINCH_CELL_STRIDE: number = 33554432;

/** Part a rounded ring that returns within rounding to an earlier corner into separate rings. */
function partPinchedRing(
  ring: readonly IAutoMovieVector2[],
): IAutoMovieVector2[][] {
  const rings: IAutoMovieVector2[][] = [];
  const open: IAutoMovieVector2[] = [];
  if (ring.length <= 16) {
    for (let i: number = 0; i < ring.length; ++i) {
      const corner: IAutoMovieVector2 = ring[i]!;
      let at: number = -1;
      for (let k: number = 0; k < open.length; ++k) {
        if (!apart(open[k]!, corner)) {
          at = k;
          break;
        }
      }
      if (at !== -1) rings.push(open.splice(at));
      open.push(corner);
    }
    rings.push(open);
    return rings;
  }
  let reach: number = 0;
  for (let i: number = 0; i < ring.length; ++i) {
    const p: IAutoMovieVector2 = ring[i]!;
    const ax: number = Math.abs(p.x);
    const ay: number = Math.abs(p.y);
    if (ax > reach) reach = ax;
    if (ay > reach) reach = ay;
  }
  const tol: number = nestedCoordinateRounding(reach);
  const cellSize: number = Math.max(tol, reach * 1e-7);
  if (!(cellSize > 0)) {
    for (let i: number = 0; i < ring.length; ++i) {
      const corner: IAutoMovieVector2 = ring[i]!;
      let at: number = -1;
      for (let k: number = 0; k < open.length; ++k) {
        if (!apart(open[k]!, corner)) {
          at = k;
          break;
        }
      }
      if (at !== -1) rings.push(open.splice(at));
      open.push(corner);
    }
    rings.push(open);
    return rings;
  }
  const cells: Map<number, number[]> = new Map();
  const openCellKeys: number[] = [];
  const cellKey = (cx: number, cy: number): number =>
    (cx + PINCH_CELL_OFFSET) * PINCH_CELL_STRIDE + (cy + PINCH_CELL_OFFSET);
  for (let i: number = 0; i < ring.length; ++i) {
    const corner: IAutoMovieVector2 = ring[i]!;
    const cx: number = Math.floor(corner.x / cellSize);
    const cy: number = Math.floor(corner.y / cellSize);
    let at: number = -1;
    for (let dx: number = -1; dx <= 1; ++dx) {
      for (let dy: number = -1; dy <= 1; ++dy) {
        const bucket: number[] | undefined = cells.get(cellKey(cx + dx, cy + dy));
        if (bucket === undefined) continue;
        for (let b: number = 0; b < bucket.length; ++b) {
          const idx: number = bucket[b]!;
          if ((at === -1 || idx < at) && !apart(open[idx]!, corner)) at = idx;
        }
      }
    }
    if (at !== -1) {
      const closed: IAutoMovieVector2[] = open.splice(at);
      const removedKeys: number[] = openCellKeys.splice(at);
      for (let k: number = 0; k < removedKeys.length; ++k) {
        const idx: number = at + k;
        const key: number = removedKeys[k]!;
        const bucket: number[] | undefined = cells.get(key);
        if (bucket === undefined) continue;
        const pos: number = bucket.indexOf(idx);
        if (pos !== -1) {
          bucket[pos] = bucket[bucket.length - 1]!;
          bucket.pop();
          if (bucket.length === 0) cells.delete(key);
        }
      }
      rings.push(closed);
    }
    const nextIdx: number = open.length;
    const key: number = cellKey(cx, cy);
    open.push(corner);
    openCellKeys.push(key);
    const bucket: number[] | undefined = cells.get(key);
    if (bucket !== undefined) bucket.push(nextIdx);
    else cells.set(key, [nextIdx]);
  }
  rings.push(open);
  return rings;
}

/** Whether two corners are two corners of a ring. */
function apart(a: IAutoMovieVector2, b: IAutoMovieVector2): boolean {
  const x: number = a.x - b.x;
  const y: number = a.y - b.y;
  const reach: number = Math.max(
    Math.abs(a.x),
    Math.abs(a.y),
    Math.abs(b.x),
    Math.abs(b.y),
  );
  return Math.sqrt(x * x + y * y) > nestedCoordinateRounding(reach);
}

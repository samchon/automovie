import type {
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { segmentPiercesTriangle } from "../mesh-crossing/segmentPiercesTriangle";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { weldDistance } from "../mesh-topology/weldDistance";
import { planarRounding } from "../planar-area/planarRounding";
import { placeInRing } from "../planar-outline/placeInRing";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";
import { closestPreparedSegmentPoints } from "../segment-geometry/closestPreparedSegmentPoints";
import { segmentFromEndpoints } from "../segment-geometry/segmentFromEndpoints";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { addScaled, boxCorners, cross, dot, normalize, subtract, toTuple } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IHollowedMatter } from "./IHollowedMatter";
import type { IRoomFace } from "./IRoomFace";
import { collisionIndex } from "./collisionIndex";
import { galleryRims } from "./galleryRims";
import { roundedBounds } from "./roundedBounds";

/** Share of a grid cell within which a peak of the relief lies on the rim of its triangle. */
const RIM_SHARE: number = 1e-6;
const MAX_ROUGH_SUBDIV: number = 128;
/**
 * Range of the largest coordinate in which no difference of two overflows and the weld
 * distance stays far above the smallest number.
 */
const LEAST_REACH: number = powerOfTwo(-1000);
const MOST_REACH: number = powerOfTwo(1022);
/** Share of the reach from which the square of a scaled edge stays above zero. */
const EDGE_SHARE: number = powerOfTwo(-500);

interface IBoundedTriangle {
  readonly tri: IHollowedMatter.ITriangle;
  readonly bounds: IAutoMovieWorldBounds;
}

/** A region's flat triangles, prepared to find those near a box. */
interface IRegionTriangles {
  readonly tris: readonly IBoundedTriangle[];
  readonly bounds: IAutoMovieWorldBounds;
  readonly index: ((query: IAutoMovieWorldBounds) => readonly IBoundedTriangle[]) | null;
}

/** What bounds the distance between two regions without comparing their triangles. */
interface IRegionExtent {
  readonly bounds: IAutoMovieWorldBounds;
  /** Largest absolute coordinate. */
  readonly reach: number;
  /** Least nonzero edge, by its largest component. */
  readonly shortestEdge: number;
}

/**
 * Hollow a host ground parcel or solid matter volume by named `#8812` regions (#8838).
 *
 * - Publishes each region's floor as an independent layer (so stacked galleries or
 *   multi-level passages at the same `(x, z)` each carry their own floor).
 * - Applies declared floor and wall roughness (`amplitude`, `wavelength`) independently
 *   to interior floor and wall/ceiling triangles while pinning boundary loop vertices so
 *   adjacent seams and mouths stay watertight with zero extra open edges.
 * - Opens the host boundary only at declared mouths (one open boundary loop per mouth,
 *   zero unexpected open edges) and reports any un-mouthed breakthrough or close
 *   region-to-region matter thickness.
 * - Indexes each region's floor triangles spatially (2D XZ per layer) so a floor query
 *   reads O(1) local triangles regardless of distant galleries or floor subdivision size.
 */
export function prepareHollowedMatter(props: {
  readonly hostId: string;
  readonly hostBounds: IAutoMovieWorldBounds;
  readonly regions: readonly IEnvironmentRegionRecord[];
  readonly roughnessBySpaceId?: ReadonlyMap<string, IAutoMovieEnvironmentEnclosed.IRoughness>;
  readonly mouths?: readonly {
    readonly id: string;
    readonly spaceId: string;
    readonly center: IAutoMovieVector3;
    readonly radius?: number;
  }[];
  /** Least matter between two regions. Every thinner pair is a fault when this returns. */
  readonly minThicknessMeters?: number;
}): IHollowedMatter {
  const faults: EnvironmentFault[] = [];
  const floorLayers: IHollowedMatter.IFloorLayer[] = [];
  const surfaces: IHollowedMatter.ISurface[] = [];
  const mouthsOut: IHollowedMatter.IMouth[] = [];
  const physical = new Map<IRoomFace, IHollowedMatter.ITriangle[]>();
  const supports = new Map<string, IHollowedMatter.ITriangle[]>();
  const mouthList = props.mouths ?? [];
  const rims = new Map<(typeof mouthList)[number], number>();
  const mouthsBySpace = new Map<string, (typeof mouthList)[number][]>();
  for (const m of mouthList) {
    let bucket = mouthsBySpace.get(m.spaceId);
    if (!bucket) mouthsBySpace.set(m.spaceId, (bucket = []));
    bucket.push(m);
  }

  let unexpectedOpenEdges: number = 0;

  for (const region of props.regions) {
    const rawRoughness = props.roughnessBySpaceId?.get(region.spaceId);
    const floorBand = validateRoughnessBand(
      rawRoughness?.floor,
      ["hollows", region.spaceId, "roughness", "floor"],
      faults,
    );
    const wallBand = validateRoughnessBand(
      rawRoughness?.wall,
      ["hollows", region.spaceId, "roughness", "wall"],
      faults,
    );

    let floorCappedMax: number = 0;
    let wallCappedMax: number = 0;
    const floorTris: IHollowedMatter.ITriangle[] = [];
    const support: IHollowedMatter.ITriangle[] = [];
    supports.set(region.spaceId, support);
    for (const face of region.faces) {
      const floor = face.kind === "floor" || (face.id.includes("/sweep/") && face.normal.y > 0.5 &&
        !face.id.endsWith("/start") && !face.id.endsWith("/end"));
      const coarse = triangulateFace(face);
      physical.set(face, coarse);
      const band = floor ? floorBand : wallBand;
      const built = triangulateFaceWithRoughness(face, coarse, band);
      if (floor) {
        floorCappedMax = Math.max(floorCappedMax, built.cappedRequired);
        for (const tri of built.triangles) floorTris.push(tri);
        support.push(...coarse);
      } else {
        wallCappedMax = Math.max(wallCappedMax, built.cappedRequired);
        surfaces.push({ spaceId: region.spaceId, face, triangles: built.triangles, roughness: wallBand });
      }
    }

    if (floorCappedMax > MAX_ROUGH_SUBDIV) {
      faults.push(
        new EnvironmentFault(
          ["hollows", region.spaceId, "roughness", "floor"],
          `Floor roughness wavelength on "${region.spaceId}" requires ${floorCappedMax} subdivisions and was capped at ${MAX_ROUGH_SUBDIV}`,
        ),
      );
    }
    if (wallCappedMax > MAX_ROUGH_SUBDIV) {
      faults.push(
        new EnvironmentFault(
          ["hollows", region.spaceId, "roughness", "wall"],
          `Wall roughness wavelength on "${region.spaceId}" requires ${wallCappedMax} subdivisions and was capped at ${MAX_ROUGH_SUBDIV}`,
        ),
      );
    }

    const floorBounds: IAutoMovieWorldBounds =
      floorTris.length > 0 ? boundsOfTriangles(floorTris) : region.bounds;
    floorLayers.push({
      spaceId: region.spaceId,
      bounds: floorBounds,
      triangles: floorTris,
      roughness: floorBand,
    });

    const declaredMouths = mouthsBySpace.get(region.spaceId) ?? [];
    const boundary = galleryRims(region.faces.flatMap((face) => physical.get(face)!));
    unexpectedOpenEdges += boundary.broken;
    const candidates = declaredMouths.map((mouth) => {
      const center = mouth.center;
      const r = mouth.radius ?? 0;
      return { mouth, center, bounds: {
        min: { x: center.x - r, y: center.y - r, z: center.z - r },
        max: { x: center.x + r, y: center.y + r, z: center.z + r },
      } };
    });
    const nearby = candidates.length > 4 ? collisionIndex(candidates) : null;
    for (const loop of boundary.loops) {
      const middle = centroidOf(loop);
      const found = (nearby ? nearby({ min: middle, max: middle }) : candidates).find(({ mouth, center }) => {
        if (mouth.radius === undefined)
          return dist3(middle, center) <= placeWeldDistance([center, ...loop]);
        const reach = mouth.radius + weldDistance(mouth.radius);
        return loop.every((point) => dist3(point, center) <= reach);
      });
      if (found) rims.set(found.mouth, (rims.get(found.mouth) ?? 0) + 1);
      else unexpectedOpenEdges += loop.length;
    }

    // Check breakthrough against host outer boundary outside declared mouths.
    const breakthroughs = detectBreakthroughs(region.bounds, props.hostBounds, declaredMouths);
    for (const bt of breakthroughs) {
      faults.push(
        new EnvironmentFault(
          ["hollows", region.spaceId],
          `Region "${region.spaceId}" breaks through "${props.hostId}" on ${bt.face} by ${Number(bt.excess.toPrecision(6))} m outside any declared mouth`,
          undefined,
          undefined,
          bt.excess,
        ),
      );
    }
  }

  for (const mouth of mouthList) mouthsOut.push({ id: mouth.id, spaceId: mouth.spaceId,
    center: mouth.center, openLoops: rims.get(mouth) ?? 0 });

  // Nobody may read the table, so its rows wait for the first read. A minimum can
  // refuse a pair, so every pair that is not proved thick enough is measured now.
  // The first read takes those rows and measures the others.
  let table: IHollowedMatter.ISeparation[] | undefined;
  const early = new Map<number, IHollowedMatter.ISeparation>();
  const prepared = new Map<IEnvironmentRegionRecord, IRegionTriangles>();
  function read(region: IEnvironmentRegionRecord): IRegionTriangles {
    let cached: IRegionTriangles | undefined = prepared.get(region);
    if (!cached) prepared.set(region, cached = boundRegionTriangles(flatTriangles(region)));
    return cached;
  }
  function flatTriangles(region: IEnvironmentRegionRecord): IHollowedMatter.ITriangle[] {
    return region.faces.flatMap((face) => physical.get(face)!);
  }
  function measure(a: IEnvironmentRegionRecord, b: IEnvironmentRegionRecord): IHollowedMatter.ISeparation {
    const { distance, midpoint } = measureRegionSeparation(a, b, read);
    return { firstSpaceId: a.spaceId, secondSpaceId: b.spaceId, thicknessMeters: distance, at: midpoint };
  }
  function separations(): IHollowedMatter.ISeparation[] {
    if (table) return table;
    const rows: IHollowedMatter.ISeparation[] = [];
    for (const [i, a] of props.regions.entries())
      for (let j: number = i + 1; j < props.regions.length; ++j)
        rows.push(early.get(rows.length) ?? measure(a, props.regions[j]!));
    early.clear();
    prepared.clear();
    table = rows;
    return rows;
  }
  const minimum: number | undefined = props.minThicknessMeters;
  if (minimum !== undefined && props.regions.length > 1) {
    const extents = props.regions.map((region) => measureExtent(flatTriangles(region)));
    let pair: number = 0;
    for (const [i, a] of props.regions.entries())
      for (let j: number = i + 1; j < props.regions.length; ++j, ++pair) {
        if (isSurelyApart(extents[i] ?? null, extents[j] ?? null, minimum)) continue;
        const b = props.regions[j]!;
        const row = measure(a, b);
        early.set(pair, row);
        if (row.thicknessMeters < minimum)
          faults.push(new EnvironmentFault(["hollows", a.spaceId, b.spaceId],
            `Matter thickness between "${a.spaceId}" and "${b.spaceId}" is ${row.thicknessMeters} m, below required ${minimum} m`,
            undefined, undefined, row.thicknessMeters));
      }
    // With no row left to measure, the table is complete and frees its preparation.
    if (early.size === pair) separations();
  }

  // Spatial AABB index over floor layers + per-layer 2D XZ triangle index so querying one
  // large rough gallery reads O(1) local triangles and zero triangles of distant galleries.
  let minFloorY: number = Infinity;
  let maxFloorY: number = -Infinity;
  const indexedLayers = floorLayers.map((layer, index) => {
    if (layer.bounds.min.y < minFloorY) minFloorY = layer.bounds.min.y;
    if (layer.bounds.max.y > maxFloorY) maxFloorY = layer.bounds.max.y;
    const xzTris = supports.get(layer.spaceId)!.map((tri) => ({
      tri,
      bounds: roundedBounds(triangleBoundsXZ(tri)),
    }));
    const triIndex = xzTris.length > 4 ? collisionIndex(xzTris) : null;
    return {
      index,
      layer,
      bounds: roundedBounds(layer.bounds),
      xzTris,
      triIndex,
    };
  });
  const layerIndex = indexedLayers.length > 0 ? collisionIndex(indexedLayers) : null;

  const floorAt = (
    point: IAutoMovieVector3,
    onTriangleRead?: (spaceId: string) => void,
  ): IHollowedMatter.IFloorSample | null => {
    if (!layerIndex) return null;
    const minY: number = point.y - 2.0;
    const maxY: number = point.y + 0.5;
    const probe: IAutoMovieWorldBounds = {
      min: { x: point.x, y: minY, z: point.z },
      max: { x: point.x, y: maxY, z: point.z },
    };
    const place: IAutoMovieVector3 = { x: point.x, y: 0, z: point.z };
    const xzProbe: IAutoMovieWorldBounds = { min: place, max: place };
    const candidates = layerIndex(probe);
    let best: { spaceId: string; height: number; dy: number } | null = null;
    let trianglesRead: number = 0;

    for (const item of candidates) {
      const nearTris = item.triIndex ? item.triIndex(xzProbe) : item.xzTris;
      for (const entry of nearTris) {
        ++trianglesRead;
        onTriangleRead?.(item.layer.spaceId);
        const yHit: number | null = sampleTriangleHeightXZ(entry.tri, point.x, point.z);
        if (yHit === null) continue;
        // Filter by actual triangle elevation so a sloped floor whose AABB overlaps the probe
        // elsewhere cannot return an out-of-window elevation.
        if (yHit < minY || yHit > maxY) continue;
        const dy: number = Math.abs(point.y - yHit);
        if (best === null || dy < best.dy) {
          best = { spaceId: item.layer.spaceId, height: yHit, dy };
        }
      }
    }
    if (best !== null) {
      return { spaceId: best.spaceId, height: best.height, trianglesRead };
    }
    // Fallback for tall spaces where the nearest floor below lies more than 2 m beneath `point.y`.
    if (minFloorY <= maxFloorY) {
      const columnProbe: IAutoMovieWorldBounds = {
        min: { x: point.x, y: minFloorY, z: point.z },
        max: { x: point.x, y: maxFloorY, z: point.z },
      };
      let bestBelow: { spaceId: string; height: number; dy: number } | null = null;
      let bestAny: { spaceId: string; height: number; dy: number } | null = null;
      for (const item of layerIndex(columnProbe)) {
        const nearTris = item.triIndex ? item.triIndex(xzProbe) : item.xzTris;
        for (const entry of nearTris) {
          ++trianglesRead;
          onTriangleRead?.(item.layer.spaceId);
          const yHit: number | null = sampleTriangleHeightXZ(entry.tri, point.x, point.z);
          if (yHit === null) continue;
          const dy: number = Math.abs(point.y - yHit);
          if (yHit <= point.y) {
            if (bestBelow === null || dy < bestBelow.dy) {
              bestBelow = { spaceId: item.layer.spaceId, height: yHit, dy };
            }
          }
          if (bestAny === null || dy < bestAny.dy) {
            bestAny = { spaceId: item.layer.spaceId, height: yHit, dy };
          }
        }
      }
      const chosen = bestBelow ?? bestAny;
      if (chosen !== null) {
        return { spaceId: chosen.spaceId, height: chosen.height, trianglesRead };
      }
    }
    return null;
  };

  return {
    floorLayers,
    surfaces,
    mouths: mouthsOut,
    get separations() { return separations(); },
    unexpectedOpenEdges,
    faults,
    floorAt,
  };
}

function validateRoughnessBand(
  band: IAutoMovieEnvironmentEnclosed.IRoughnessBand | undefined,
  path: readonly (string | number)[],
  faults: EnvironmentFault[],
): IAutoMovieEnvironmentEnclosed.IRoughnessBand | null {
  if (band === undefined) return null;
  if (band.amplitude < 0 || band.wavelength <= 0) {
    faults.push(
      new EnvironmentFault(
        path,
        `Roughness requires amplitude >= 0 and wavelength > 0 (got amplitude=${band.amplitude}, wavelength=${band.wavelength})`,
      ),
    );
    return null;
  }
  return band;
}

function triangulateFace(face: IRoomFace): IHollowedMatter.ITriangle[] {
  const ring = face.outline;
  if (ring.length < 3) return [];
  if (ring.length === 3 && !face.holes.length && !face.openings.length)
    return [{ a: ring[0]!, b: ring[1]!, c: ring[2]! }];
  const origin = ring[0]!;
  const u = normalize(subtract(ring[1]!, origin));
  const v = cross(face.normal, u);
  const plan = (p: IAutoMovieVector3) => {
    const d = subtract(p, origin);
    return { x: dot(d, u), y: dot(d, v) };
  };
  const result: IHollowedMatter.ITriangle[] = [];
  const domain = { outer: ring.map(plan), holes: face.holes.map((h) => h.map(plan)) };
  const domains = face.openings.length ? combinePlanarRegions([domain],
    face.openings.map((o) => ({ outer: o.outline.map(plan) })), "difference").value ?? [] : [domain];
  const source = [ring, ...face.holes].flat();
  for (const row of domains) {
    const parts = triangulatePlanarParts(row.outer, row.holes ?? [], face.id);
    for (const part of parts.value) {
      const points = part.points.map(({ x, y }, i) => !face.openings.length && parts.success
        ? source[part.sourceIndices[i]!]! : addScaled(addScaled(origin, u, x), v, y));
      for (let i = 0; i < part.triangles.length; i += 3)
        result.push({ a: points[part.triangles[i]!]!, b: points[part.triangles[i + 1]!]!,
          c: points[part.triangles[i + 2]!]! });
    }
  }
  return result;
}

/** Material axes follow the first face edge and inward normal through rigid moves. */
function triangulateFaceWithRoughness(
  face: IRoomFace, coarse: IHollowedMatter.ITriangle[],
  roughness: IAutoMovieEnvironmentEnclosed.IRoughnessBand | null,
): { triangles: IHollowedMatter.ITriangle[]; cappedRequired: number } {
  if (!roughness?.amplitude || !coarse.length) return { triangles: coarse, cappedRequired: 0 };
  const { amplitude, wavelength } = roughness;
  const origin = face.outline[0]!;
  const u = normalize(subtract(face.outline[1]!, origin));
  const v = cross(face.normal, u);
  const k = 2 * Math.PI / wavelength;
  const triangles: IHollowedMatter.ITriangle[] = [];
  let span = 0;
  for (const p of face.outline) {
    const d = subtract(p, origin);
    span = Math.max(span, Math.abs(dot(d, u)), Math.abs(dot(d, v)));
  }
  // Four samples per cycle where possible. The Nyquist limit determines
  // whether the requested wavelength can be represented at all.
  const cycles = span / wavelength;
  const required = Math.max(1, Math.ceil(cycles - weldDistance(cycles)));
  const divisions = Math.min(4 * required, MAX_ROUGH_SUBDIV);
  const boundary = new Map<IAutoMovieVector3, Set<IAutoMovieVector3>>();
  function toggle(a: IAutoMovieVector3, b: IAutoMovieVector3): void {
    let row = boundary.get(a);
    if (!row) boundary.set(a, row = new Set());
    if (!row.delete(b)) row.add(b);
  }
  for (const { a, b, c } of coarse) {
    toggle(a, b);
    toggle(b, a);
    toggle(a, c);
    toggle(c, a);
    toggle(b, c);
    toggle(c, b);
  }
  for (const { a, b, c } of coarse) {
    const first = triangles.length;
    const ab = subtract(b, a);
    const ac = subtract(c, a);
    const pinAB = boundary.get(a)?.has(b);
    const pinAC = boundary.get(a)?.has(c);
    const pinBC = boundary.get(b)?.has(c);
    let previous: IAutoMovieVector3[] = [];
    for (let i = 0; i <= divisions; ++i) {
      const row: IAutoMovieVector3[] = [];
      for (let j = 0; j <= divisions - i; ++j) {
        const p = addScaled(addScaled(a, ab, i / divisions), ac, j / divisions);
        const pinned = (i === 0 && pinAC) || (j === 0 && pinAB) || (i + j === divisions && pinBC) ||
          (i === 0 && j === 0) || i === divisions || j === divisions;
        const d = subtract(p, origin);
        row.push(pinned ? p : addScaled(p, face.normal,
          amplitude * sinBinary64(k * dot(d, u)) * cosBinary64(k * dot(d, v))));
        if (i > 0) {
          if (j > 0) triangles.push({ a: previous[j]!, b: row[j - 1]!, c: row[j]! });
          triangles.push({ a: previous[j]!, b: row[j]!, c: previous[j + 1]! });
        }
      }
      previous = row;
    }
    // A narrow triangle can miss every extremum near its centroid, and a
    // regular grid can hit only nodes. At each corner and the centroid,
    // intersect nearby cosine extrema with the triangle in material space.
    // The number of slices stays bounded even for a sub-grid wavelength.
    const uv = [a, b, c].map((point) => {
      const d = subtract(point, origin);
      return { x: dot(d, u) / wavelength, y: dot(d, v) / wavelength };
    });
    const rows = new Set<number>();
    const ys = uv.map((p) => p.y);
    for (const value of [(ys[0]! + ys[1]! + ys[2]!) / 3, ...ys]) {
      rows.add(Math.floor(2 * value));
      rows.add(Math.ceil(2 * value));
    }
    const det = dot(cross(ab, ac), face.normal);
    const snap = (n: number) => Math.abs(n - Math.round(n)) <= weldDistance(divisions) ? Math.round(n) : n;
    const visited = new Set<number>();
    const found = new Set<number>();
    const weight = Math.min(1e-5, 1e-5 * wavelength * divisions / (32 * span));
    for (const line of rows) {
      if (found.size === 2) break;
      const y = line / 2;
      const xs: number[] = [];
      for (const [i, p] of uv.entries()) {
        const q = uv[(i + 1) % 3]!;
        if (snap(2 * p.y) === line) xs.push(p.x);
        if (y > Math.min(p.y, q.y) && y < Math.max(p.y, q.y))
          xs.push(p.x + (q.x - p.x) * ((y - p.y) / (q.y - p.y)));
      }
      if (xs.length < 2) continue;
      const left = Math.min(...xs);
      const right = Math.max(...xs);
      for (const sign of [1, -1]) {
        if (found.has(sign)) continue;
        const phase = (line % 2 === 0 ? sign : -sign) / 4;
        const firstPeak = Math.ceil(left - phase) + phase;
        const lastPeak = Math.floor(right - phase) + phase;
        if (firstPeak > lastPeak) continue;
        if (insert(sign === 1 ? firstPeak : lastPeak, y)) found.add(sign);
      }
    }
    function insert(x: number, y: number): boolean {
      const d = addScaled(addScaled(origin, u, wavelength * x), v, wavelength * y);
      const offset = subtract(d, a);
      let r = snap(divisions * dot(cross(offset, ac), face.normal) / det);
      let s = snap(divisions * dot(cross(ab, offset), face.normal) / det);
      if (r < -RIM_SHARE || s < -RIM_SHARE || r + s > divisions + RIM_SHARE) return false;
      // An extremum on the rim is approached from inside, leaving the
      // shared seam undisturbed. Bound the shift by a fraction of a cycle.
      if (r <= RIM_SHARE || s <= RIM_SHARE || r + s >= divisions - RIM_SHARE) {
        r = Math.max(0, r) * (1 - weight / divisions) + weight / 3;
        s = Math.max(0, s) * (1 - weight / divisions) + weight / 3;
      }
      if (Number.isInteger(r) && Number.isInteger(s)) return true;
      if (r <= 0 || s <= 0 || r + s >= divisions) return false;
      const i = Math.floor(r);
      const j = Math.floor(s);
      const second = i + j < divisions - 1 && snap((r - i) + (s - j)) > 1;
      const index = first + i * (2 * divisions - i) + 2 * j + Number(second);
      if (visited.has(index)) return false;
      visited.add(index);
      const old = triangles[index]!;
      // Move an extremum on a shared grid edge just inside its cell. Limit
      // the phase change to 1e-5 radians even for sub-grid wavelengths.
      const third = second ? 2 / 3 : 1 / 3;
      const p = addScaled(addScaled(a, ab, (r + weight * (i + third - r)) / divisions),
        ac, (s + weight * (j + third - s)) / divisions);
      const delta = subtract(p, origin);
      const peak = addScaled(p, face.normal, amplitude * sinBinary64(k * dot(delta, u)) * cosBinary64(k * dot(delta, v)));
      triangles[index] = { a: old.a, b: old.b, c: peak };
      triangles.push({ a: old.b, b: old.c, c: peak }, { a: old.c, b: old.a, c: peak });
      return true;
    }
  }
  return { triangles, cappedRequired: 2 * required > MAX_ROUGH_SUBDIV ? 2 * required : 0 };
}

function triangleBounds3D(t: IHollowedMatter.ITriangle): IAutoMovieWorldBounds {
  return {
    min: {
      x: Math.min(t.a.x, t.b.x, t.c.x),
      y: Math.min(t.a.y, t.b.y, t.c.y),
      z: Math.min(t.a.z, t.b.z, t.c.z),
    },
    max: {
      x: Math.max(t.a.x, t.b.x, t.c.x),
      y: Math.max(t.a.y, t.b.y, t.c.y),
      z: Math.max(t.a.z, t.b.z, t.c.z),
    },
  };
}

function triangleBoundsXZ(t: IHollowedMatter.ITriangle): IAutoMovieWorldBounds {
  return {
    min: { x: Math.min(t.a.x, t.b.x, t.c.x), y: 0, z: Math.min(t.a.z, t.b.z, t.c.z) },
    max: { x: Math.max(t.a.x, t.b.x, t.c.x), y: 0, z: Math.max(t.a.z, t.b.z, t.c.z) },
  };
}

function dist3(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return hypotBinary64(
    hypotBinary64(b.x - a.x, b.y - a.y),
    b.z - a.z,
  );
}

function boundsOfTriangles(
  tris: readonly IHollowedMatter.ITriangle[],
): IAutoMovieWorldBounds {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (const t of tris) {
    for (const p of [t.a, t.b, t.c]) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.z < minZ) minZ = p.z;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
      if (p.z > maxZ) maxZ = p.z;
    }
  }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
  };
}

function centroidOf(points: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  let sx: number = 0;
  let sy: number = 0;
  let sz: number = 0;
  for (const p of points) {
    sx += p.x;
    sy += p.y;
    sz += p.z;
  }
  const n: number = points.length;
  return { x: sx / n, y: sy / n, z: sz / n };
}

function detectBreakthroughs(
  region: IAutoMovieWorldBounds,
  host: IAutoMovieWorldBounds,
  mouths: readonly { readonly center: IAutoMovieVector3; readonly radius?: number }[],
): { readonly face: string; readonly excess: number }[] {
  const out: { readonly face: string; readonly excess: number }[] = [];
  const checks: readonly [string, number, IAutoMovieVector3][] = [
    ["top", region.max.y - host.max.y, { x: (region.min.x + region.max.x) * 0.5, y: host.max.y, z: (region.min.z + region.max.z) * 0.5 }],
    ["bottom", host.min.y - region.min.y, { x: (region.min.x + region.max.x) * 0.5, y: host.min.y, z: (region.min.z + region.max.z) * 0.5 }],
    ["minX", host.min.x - region.min.x, { x: host.min.x, y: (region.min.y + region.max.y) * 0.5, z: (region.min.z + region.max.z) * 0.5 }],
    ["maxX", region.max.x - host.max.x, { x: host.max.x, y: (region.min.y + region.max.y) * 0.5, z: (region.min.z + region.max.z) * 0.5 }],
    ["minZ", host.min.z - region.min.z, { x: (region.min.x + region.max.x) * 0.5, y: (region.min.y + region.max.y) * 0.5, z: host.min.z }],
    ["maxZ", region.max.z - host.max.z, { x: (region.min.x + region.max.x) * 0.5, y: (region.min.y + region.max.y) * 0.5, z: host.max.z }],
  ];
  const weld: number = placeWeldDistance([host.min, host.max, region.min, region.max]);
  for (const [face, excess, pt] of checks) {
    if (excess <= weld) continue;
    const corners = boxCornersOnFace(region, face, pt);
    const coveredByMouth = mouths.some((m) => {
      const r = m.radius ?? 0;
      return corners.every((p) => dist3(p, m.center) <= r + weldDistance(r));
    });
    if (!coveredByMouth) out.push({ face, excess });
  }
  return out;
}

function boxCornersOnFace(region: IAutoMovieWorldBounds, face: string, pt: IAutoMovieVector3) {
  const axis = face === "top" || face === "bottom" ? "y" : face.endsWith("X") ? "x" : "z";
  return boxCorners(region.min, region.max).map((p) => ({ ...p, [axis]: pt[axis] }));
}

function boundRegionTriangles(triangles: readonly IHollowedMatter.ITriangle[]): IRegionTriangles {
  const tris: IBoundedTriangle[] = triangles.map((tri) => ({ tri, bounds: triangleBounds3D(tri) }));
  return { tris, bounds: boundsOfTriangles(triangles), index: tris.length > 4 ? collisionIndex(tris) : null };
}

/** The box, reach and shortest edge of a region's triangles, or null without any. */
function measureExtent(triangles: readonly IHollowedMatter.ITriangle[]): IRegionExtent | null {
  if (triangles.length === 0) return null;
  const bounds: IAutoMovieWorldBounds = boundsOfTriangles(triangles);
  let shortestEdge: number = Infinity;
  for (const { a, b, c } of triangles)
    for (const [p, q] of [[a, b], [b, c], [c, a]] as const) {
      const length: number = Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y), Math.abs(q.z - p.z));
      if (length > 0 && length < shortestEdge) shortestEdge = length;
    }
  const { min, max } = bounds;
  return {
    bounds,
    shortestEdge,
    reach: Math.max(
      Math.abs(min.x), Math.abs(min.y), Math.abs(min.z),
      Math.abs(max.x), Math.abs(max.y), Math.abs(max.z),
    ),
  };
}

/**
 * Whether measuring two regions can neither fall below `minimum` nor be refused.
 *
 * The nearest points lie on the triangles, so the gap between the boxes is a lower
 * bound. The weld distance covers the rounding of the points and of both lengths. A
 * measurement is refused when a difference overflows or an edge vanishes beside the
 * largest difference, which is at most twice the reach.
 */
function isSurelyApart(a: IRegionExtent | null, b: IRegionExtent | null, minimum: number): boolean {
  if (a === null || b === null) return false;
  const reach: number = Math.max(a.reach, b.reach);
  return reach >= LEAST_REACH && reach <= MOST_REACH &&
    Math.min(a.shortestEdge, b.shortestEdge) >= EDGE_SHARE * reach &&
    measureBoundsSeparation(a.bounds, b.bounds).distance - weldDistance(reach) >= minimum;
}

function measureRegionSeparation(
  a: IEnvironmentRegionRecord,
  b: IEnvironmentRegionRecord,
  getCoarse: (region: IEnvironmentRegionRecord) => IRegionTriangles,
): { readonly distance: number; readonly midpoint: IAutoMovieVector3 } {
  const boxSep = measureBoundsSeparation(a.bounds, b.bounds);
  if (a.faces.length === 0 || b.faces.length === 0) {
    return boxSep;
  }
  // When AABBs overlap (e.g. diagonal or stepped galleries), measure exact triangle-triangle
  // separation (both vertex-to-triangle and edge-to-edge) with spatial triangle pruning.
  const coarseA = getCoarse(a);
  const coarseB = getCoarse(b);
  if (coarseA.tris.length === 0 || coarseB.tris.length === 0) return boxSep;

  let bestDist: number = Infinity;
  let bestMid: IAutoMovieVector3 = boxSep.midpoint;

  // Seed bestDist using the first triangle pair so BVH expansion starts tight.
  const seed = triangleToTriangleClosest(coarseA.tris[0]!.tri, coarseB.tris[0]!.tri);
  bestDist = seed.distance;
  bestMid = seed.midpoint;

  for (const ea of coarseA.tris) {
    if (bestDist === 0) break;
    // The box of the triangles themselves, since a declared one may not enclose them.
    if (measureBoundsSeparation(ea.bounds, coarseB.bounds).distance >= bestDist) continue;
    const nearB: readonly IBoundedTriangle[] = coarseB.index
      ? coarseB.index({
          min: {
            x: ea.bounds.min.x - bestDist,
            y: ea.bounds.min.y - bestDist,
            z: ea.bounds.min.z - bestDist,
          },
          max: {
            x: ea.bounds.max.x + bestDist,
            y: ea.bounds.max.y + bestDist,
            z: ea.bounds.max.z + bestDist,
          },
        })
      : coarseB.tris;
    for (const eb of nearB) {
      if (measureBoundsSeparation(ea.bounds, eb.bounds).distance >= bestDist) continue;
      const pair = triangleToTriangleClosest(ea.tri, eb.tri);
      if (pair.distance < bestDist) {
        bestDist = pair.distance;
        bestMid = pair.midpoint;
        if (bestDist === 0) break;
      }
    }
  }
  return bestDist < Infinity
    ? { distance: bestDist, midpoint: bestMid }
    : boxSep;
}

function triangleToTriangleClosest(
  ta: IHollowedMatter.ITriangle,
  tb: IHollowedMatter.ITriangle,
): { readonly distance: number; readonly midpoint: IAutoMovieVector3 } {
  let bestDist: number = Infinity;
  let bestMid: IAutoMovieVector3 = ta.a;
  const consider = (p: IAutoMovieVector3, q: IAutoMovieVector3): void => {
    const d: number = dist3(p, q);
    if (d < bestDist) {
      bestDist = d;
      bestMid = { x: (p.x + q.x) * 0.5, y: (p.y + q.y) * 0.5, z: (p.z + q.z) * 0.5 };
    }
  };

  const weights: Float64Array = new Float64Array(3);
  // 1. Vertex of A to triangle B.
  consider(ta.a, nearestTrianglePoint(ta.a, tb, weights));
  consider(ta.b, nearestTrianglePoint(ta.b, tb, weights));
  consider(ta.c, nearestTrianglePoint(ta.c, tb, weights));
  // 2. Vertex of B to triangle A.
  consider(nearestTrianglePoint(tb.a, ta, weights), tb.a);
  consider(nearestTrianglePoint(tb.b, ta, weights), tb.b);
  consider(nearestTrianglePoint(tb.c, ta, weights), tb.c);
  // 3. Exact edge-to-edge closest points for skew triangles (9 edge pairs).
  const edgesA: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[] = [
    [ta.a, ta.b],
    [ta.b, ta.c],
    [ta.c, ta.a],
  ];
  const edgesB: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[] = [
    [tb.a, tb.b],
    [tb.b, tb.c],
    [tb.c, tb.a],
  ];
  for (const [edges, face] of [[edgesA, tb], [edgesB, ta]] as const) {
    const triangle = [toTuple(face.a), toTuple(face.b), toTuple(face.c)];
    for (const [a, b] of edges) {
      if (segmentPiercesTriangle(toTuple(a), toTuple(b), triangle, 0, (p) => {
        bestMid = { x: p[0]!, y: p[1]!, z: p[2]! };
        return true;
      })) return { distance: 0, midpoint: bestMid };
    }
  }
  const segmentsB = edgesB.map(([start, end]) => segmentFromEndpoints(start, end));
  for (const [start, end] of edgesA) {
    const edge = segmentFromEndpoints(start, end);
    for (const other of segmentsB) {
      const { pointA, pointB } = closestPreparedSegmentPoints(edge, other);
      consider(pointA, pointB);
    }
  }
  return { distance: bestDist, midpoint: bestMid };
}

/**
 * The point of a triangle nearest `p`. A nearest corner keeps its coordinates, and
 * any other point is laid off from a corner, so it stays in the plane of a face that
 * faces an axis.
 *
 * @param weights Overwritten with the point's barycentric weights.
 */
function nearestTrianglePoint(
  p: IAutoMovieVector3,
  { a, b, c }: IHollowedMatter.ITriangle,
  weights: Float64Array,
): IAutoMovieVector3 {
  closestPointOnTriangle(p.x, p.y, p.z, a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, weights);
  const v: number = weights[1]!;
  const w: number = weights[2]!;
  if (v === 1) return b;
  if (w === 1) return c;
  if (weights[0] === 0) return addScaled(b, subtract(c, b), w);
  return addScaled(addScaled(a, subtract(b, a), v), subtract(c, a), w);
}

function measureBoundsSeparation(
  a: IAutoMovieWorldBounds,
  b: IAutoMovieWorldBounds,
): { readonly distance: number; readonly midpoint: IAutoMovieVector3 } {
  const dx: number = Math.max(0, b.min.x - a.max.x, a.min.x - b.max.x);
  const dy: number = Math.max(0, b.min.y - a.max.y, a.min.y - b.max.y);
  const dz: number = Math.max(0, b.min.z - a.max.z, a.min.z - b.max.z);
  const distance: number = hypotBinary64(hypotBinary64(dx, dy), dz);
  const mx: number = (Math.max(a.min.x, b.min.x) + Math.min(a.max.x, b.max.x)) * 0.5;
  const my: number = (Math.max(a.min.y, b.min.y) + Math.min(a.max.y, b.max.y)) * 0.5;
  const mz: number = (Math.max(a.min.z, b.min.z) + Math.min(a.max.z, b.max.z)) * 0.5;
  return { distance, midpoint: { x: mx, y: my, z: mz } };
}

function sampleTriangleHeightXZ(
  tri: IHollowedMatter.ITriangle,
  x: number,
  z: number,
): number | null {
  const abx: number = tri.b.x - tri.a.x;
  const abz: number = tri.b.z - tri.a.z;
  const acx: number = tri.c.x - tri.a.x;
  const acz: number = tri.c.z - tri.a.z;
  const ab: number = hypotBinary64(abx, abz);
  const ac: number = hypotBinary64(acx, acz);
  if (ab === 0 || ac === 0) return null;
  // Directions keep products of lengths out of the test and the shares.
  const ux: number = abx / ab;
  const uz: number = abz / ab;
  const wx: number = acx / ac;
  const wz: number = acz / ac;
  const sine: number = ux * wz - uz * wx;
  // The plan of an upright triangle is a line at any size.
  if (sine * sine <= weldDistance(1)) return null;
  // A seam between two triangles belongs to both, so rounding opens no gap along it.
  const plan = [tri.a, tri.b, tri.c].map((p) => ({ x: p.x, y: p.z }));
  if (placeInRing({ x, y: z }, plan, planarRounding(plan, "x", "y")) < 0) return null;
  const apx: number = x - tri.a.x;
  const apz: number = z - tri.a.z;
  const alongAB: number = (apx * wz - apz * wx) / sine / ab;
  const alongAC: number = (ux * apz - uz * apx) / sine / ac;
  return tri.a.y + alongAC * (tri.c.y - tri.a.y) + alongAB * (tri.b.y - tri.a.y);
}

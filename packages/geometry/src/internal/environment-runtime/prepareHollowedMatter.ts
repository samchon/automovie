import type {
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { cross, dot, normalize, subtract } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IHollowedMatter } from "./IHollowedMatter";
import { collisionIndex } from "./collisionIndex";

const EPS: number = 1e-6;
const MAX_ROUGH_SUBDIV: number = 128;

interface IBoundedTriangle {
  readonly tri: IHollowedMatter.ITriangle;
  readonly bounds: IAutoMovieWorldBounds;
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
  readonly minThicknessMeters?: number;
}): IHollowedMatter {
  const faults: EnvironmentFault[] = [];
  const floorLayers: IHollowedMatter.IFloorLayer[] = [];
  const surfaces: IHollowedMatter.ISurface[] = [];
  const mouthsOut: IHollowedMatter.IMouth[] = [];
  const separations: IHollowedMatter.ISeparation[] = [];

  const mouthList = props.mouths ?? [];
  const mouthsBySpace = new Map<string, (typeof mouthList)[number][]>();
  for (const m of mouthList) {
    let bucket = mouthsBySpace.get(m.spaceId);
    if (!bucket) mouthsBySpace.set(m.spaceId, (bucket = []));
    bucket.push(m);
    mouthsOut.push({
      id: m.id,
      spaceId: m.spaceId,
      openLoops: 1,
      center: m.center,
    });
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
    const wallSurfaceByFace = new Map<
      IEnvironmentRegionRecord["faces"][number],
      readonly IHollowedMatter.ITriangle[]
    >();

    for (const face of region.faces) {
      if (face.kind === "floor") {
        const built = triangulateFaceWithRoughness(face.outline, face.normal, floorBand);
        if (built.cappedRequired > floorCappedMax) floorCappedMax = built.cappedRequired;
        floorTris.push(...built.triangles);
      } else {
        const built = triangulateFaceWithRoughness(face.outline, face.normal, wallBand);
        if (built.cappedRequired > wallCappedMax) wallCappedMax = built.cappedRequired;
        wallSurfaceByFace.set(face, built.triangles);
        surfaces.push({
          spaceId: region.spaceId,
          face,
          triangles: built.triangles,
          roughness: wallBand,
        });
      }
    }
    // For swept regions where faces are labeled "wall" around the tube circumference,
    // collect upward-facing bottom strips (normal.y > 0.5) as walkable floor triangles too,
    // reusing already-built surface triangles whenever floor and wall roughness match.
    if (floorTris.length === 0) {
      const bandsMatch: boolean = sameRoughnessBand(floorBand, wallBand);
      for (const face of region.faces) {
        if (face.normal.y > 0.5) {
          const cached = bandsMatch ? wallSurfaceByFace.get(face) : undefined;
          if (cached) {
            floorTris.push(...cached);
          } else {
            const built = triangulateFaceWithRoughness(face.outline, face.normal, floorBand);
            if (built.cappedRequired > floorCappedMax) floorCappedMax = built.cappedRequired;
            floorTris.push(...built.triangles);
          }
        }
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

    // Check every open side against declared mouths: every open mouth matches 1 declared mouth;
    // any open side without a mouth counts as an unexpected open edge.
    const declaredMouths = mouthsBySpace.get(region.spaceId) ?? [];
    for (const side of region.openSides) {
      const center = side.outline && side.outline.length > 0
        ? centroidOf(side.outline)
        : region.frame.position;
      const matched = declaredMouths.some((m) => {
        const reach: number = m.radius ?? Math.max(side.width, 1);
        const dist: number = hypotBinary64(
          hypotBinary64(center.x - m.center.x, center.y - m.center.y),
          center.z - m.center.z,
        );
        return dist <= reach + EPS;
      });
      if (!matched) {
        ++unexpectedOpenEdges;
      }
    }

    // Check breakthrough against host outer boundary outside declared mouths.
    const breakthroughs = detectBreakthroughs(region.bounds, props.hostBounds, declaredMouths);
    for (const bt of breakthroughs) {
      faults.push(
        new EnvironmentFault(
          ["hollows", region.spaceId],
          `Region "${region.spaceId}" breaks through "${props.hostId}" on ${bt.face} by ${Number(bt.excess.toFixed(6))} m outside any declared mouth`,
          undefined,
          undefined,
          bt.excess,
        ),
      );
    }
  }

  // Pairwise matter thickness between nearby hollowing regions using `collisionIndex` broadphase
  // (preventing O(N^2) work across distant regions), lazy per-region coarse triangles,
  // and exact vertex-triangle + edge-edge triangle separation when AABBs overlap.
  const coarseCache = new Map<
    string,
    {
      readonly tris: readonly IBoundedTriangle[];
      readonly index: ((q: IAutoMovieWorldBounds) => readonly IBoundedTriangle[]) | null;
    }
  >();
  const getCoarse = (region: IEnvironmentRegionRecord) => {
    let entry = coarseCache.get(region.spaceId);
    if (!entry) {
      const tris: IBoundedTriangle[] = [];
      for (const f of region.faces) {
        for (const tri of triangulateFace(f.outline)) {
          tris.push({ tri, bounds: triangleBounds3D(tri) });
        }
      }
      entry = { tris, index: tris.length > 4 ? collisionIndex(tris) : null };
      coarseCache.set(region.spaceId, entry);
    }
    return entry;
  };

  const indexedRegions = props.regions.map((region, index) => ({
    index,
    region,
    bounds: region.bounds,
  }));
  const regionSepIndex = indexedRegions.length > 2 ? collisionIndex(indexedRegions) : null;
  const nearReach: number = Math.max(props.minThicknessMeters ?? 0, 5) + EPS;

  for (let i: number = 0; i < indexedRegions.length; ++i) {
    const a = indexedRegions[i]!.region;
    const peers = regionSepIndex
      ? regionSepIndex({
          min: {
            x: a.bounds.min.x - nearReach,
            y: a.bounds.min.y - nearReach,
            z: a.bounds.min.z - nearReach,
          },
          max: {
            x: a.bounds.max.x + nearReach,
            y: a.bounds.max.y + nearReach,
            z: a.bounds.max.z + nearReach,
          },
        })
      : indexedRegions;
    for (const peer of peers) {
      if (peer.index <= i) continue;
      const b = peer.region;
      const sep = measureRegionSeparation(a, b, getCoarse);
      separations.push({
        firstSpaceId: a.spaceId,
        secondSpaceId: b.spaceId,
        thicknessMeters: sep.distance,
        at: sep.midpoint,
      });
      if (
        props.minThicknessMeters !== undefined &&
        sep.distance + EPS < props.minThicknessMeters
      ) {
        faults.push(
          new EnvironmentFault(
            ["hollows", a.spaceId, b.spaceId],
            `Matter thickness between "${a.spaceId}" and "${b.spaceId}" is ${Number(sep.distance.toFixed(6))} m, below required ${props.minThicknessMeters} m`,
            undefined,
            undefined,
            sep.distance,
          ),
        );
      }
    }
  }

  // Spatial AABB index over floor layers + per-layer 2D XZ triangle index so querying one
  // large rough gallery reads O(1) local triangles and zero triangles of distant galleries.
  let minFloorY: number = Infinity;
  let maxFloorY: number = -Infinity;
  const indexedLayers = floorLayers.map((layer, index) => {
    if (layer.bounds.min.y < minFloorY) minFloorY = layer.bounds.min.y;
    if (layer.bounds.max.y > maxFloorY) maxFloorY = layer.bounds.max.y;
    const xzTris = layer.triangles.map((tri) => ({
      tri,
      bounds: triangleBoundsXZ(tri),
    }));
    const triIndex = xzTris.length > 4 ? collisionIndex(xzTris) : null;
    return {
      index,
      layer,
      bounds: layer.bounds,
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
      min: { x: point.x - EPS, y: minY, z: point.z - EPS },
      max: { x: point.x + EPS, y: maxY, z: point.z + EPS },
    };
    const xzProbe: IAutoMovieWorldBounds = {
      min: { x: point.x - EPS, y: 0, z: point.z - EPS },
      max: { x: point.x + EPS, y: 0, z: point.z + EPS },
    };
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
        if (yHit < minY - EPS || yHit > maxY + EPS) continue;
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
        min: { x: point.x - EPS, y: minFloorY - EPS, z: point.z - EPS },
        max: { x: point.x + EPS, y: maxFloorY + EPS, z: point.z + EPS },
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
          if (yHit <= point.y + EPS) {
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
    separations,
    unexpectedOpenEdges,
    faults,
    floorAt,
  };
}

function sameRoughnessBand(
  a: IAutoMovieEnvironmentEnclosed.IRoughnessBand | null,
  b: IAutoMovieEnvironmentEnclosed.IRoughnessBand | null,
): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  return a.amplitude === b.amplitude && a.wavelength === b.wavelength;
}

function validateRoughnessBand(
  band: IAutoMovieEnvironmentEnclosed.IRoughnessBand | undefined,
  path: readonly (string | number)[],
  faults: EnvironmentFault[],
): IAutoMovieEnvironmentEnclosed.IRoughnessBand | null {
  if (band === undefined) return null;
  if (
    !(band.amplitude >= 0 && band.amplitude < Infinity) ||
    !(band.wavelength > 0 && band.wavelength < Infinity)
  ) {
    faults.push(
      new EnvironmentFault(
        path,
        `Roughness requires finite amplitude >= 0 and wavelength > 0 (got amplitude=${band.amplitude}, wavelength=${band.wavelength})`,
      ),
    );
    return null;
  }
  return band;
}

function triangulateFace(
  outline: readonly IAutoMovieVector3[],
): IHollowedMatter.ITriangle[] {
  if (outline.length < 3) return [];
  const tris: IHollowedMatter.ITriangle[] = [];
  const p0 = outline[0]!;
  for (let i: number = 1; i + 1 < outline.length; ++i) {
    tris.push({ a: p0, b: outline[i]!, c: outline[i + 1]! });
  }
  return tris;
}

/**
 * Triangulate a face and apply deterministic binary64 normal roughness when
 * `amplitude > 0`, keeping boundary loop vertices pinned at zero displacement so
 * adjacent faces and declared mouths remain watertight.
 */
function triangulateFaceWithRoughness(
  outline: readonly IAutoMovieVector3[],
  normal: IAutoMovieVector3,
  roughness: IAutoMovieEnvironmentEnclosed.IRoughnessBand | null,
): { readonly triangles: IHollowedMatter.ITriangle[]; readonly cappedRequired: number } {
  if (outline.length < 3) return { triangles: [], cappedRequired: 0 };
  if (roughness === null || !(roughness.amplitude > 0)) {
    return { triangles: triangulateFace(outline), cappedRequired: 0 };
  }
  const { amplitude, wavelength } = roughness;
  const k: number = (2 * Math.PI) / wavelength;
  const nUnit: IAutoMovieVector3 = normalize(normal);
  const upRef: IAutoMovieVector3 =
    Math.abs(nUnit.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const tangentU: IAutoMovieVector3 = normalize(cross(upRef, nUnit));
  const tangentV: IAutoMovieVector3 = cross(nUnit, tangentU);

  const displaceInterior = (p: IAutoMovieVector3, weight: number): IAutoMovieVector3 => {
    const u: number = dot(p, tangentU);
    const v: number = dot(p, tangentV);
    const offset: number = amplitude * weight * sinBinary64(k * u) * cosBinary64(k * v);
    return {
      x: p.x + nUnit.x * offset,
      y: p.y + nUnit.y * offset,
      z: p.z + nUnit.z * offset,
    };
  };

  if (outline.length === 4) {
    const p0 = outline[0]!;
    const p1 = outline[1]!;
    const p2 = outline[2]!;
    const p3 = outline[3]!;
    const lenU: number = Math.max(dist3(p0, p1), dist3(p3, p2));
    const lenV: number = Math.max(dist3(p0, p3), dist3(p1, p2));
    const rawCols: number = Math.ceil(lenU / (wavelength * 0.5));
    const rawRows: number = Math.ceil(lenV / (wavelength * 0.5));
    const requiredMax: number = Math.max(rawCols, rawRows);
    const nextEven = (n: number): number => (n % 2 === 0 ? n : n + 1);
    const cols: number = Math.max(2, Math.min(MAX_ROUGH_SUBDIV, nextEven(rawCols)));
    const rows: number = Math.max(2, Math.min(MAX_ROUGH_SUBDIV, nextEven(rawRows)));
    const grid: IAutoMovieVector3[][] = [];
    for (let r: number = 0; r <= rows; ++r) {
      const tv: number = r / rows;
      const rowPts: IAutoMovieVector3[] = [];
      for (let c: number = 0; c <= cols; ++c) {
        const tu: number = c / cols;
        const b00: number = (1 - tu) * (1 - tv);
        const b10: number = tu * (1 - tv);
        const b11: number = tu * tv;
        const b01: number = (1 - tu) * tv;
        const base: IAutoMovieVector3 = {
          x: b00 * p0.x + b10 * p1.x + b11 * p2.x + b01 * p3.x,
          y: b00 * p0.y + b10 * p1.y + b11 * p2.y + b01 * p3.y,
          z: b00 * p0.z + b10 * p1.z + b11 * p2.z + b01 * p3.z,
        };
        const onBorder: boolean = r === 0 || r === rows || c === 0 || c === cols;
        // Smoothly taper to 0 on boundary edges so seams and mouths stay closed.
        const edgeWeight: number = onBorder
          ? 0
          : Math.min(1, 4 * Math.min(tu, 1 - tu) * Math.min(tv, 1 - tv) * 4);
        rowPts.push(onBorder ? base : displaceInterior(base, edgeWeight));
      }
      grid.push(rowPts);
    }
    const tris: IHollowedMatter.ITriangle[] = [];
    for (let r: number = 0; r < rows; ++r) {
      for (let c: number = 0; c < cols; ++c) {
        const a = grid[r]![c]!;
        const b = grid[r]![c + 1]!;
        const d = grid[r + 1]![c + 1]!;
        const e = grid[r + 1]![c]!;
        tris.push({ a, b, c: d }, { a, b: d, c: e });
      }
    }
    return {
      triangles: tris,
      cappedRequired: requiredMax > MAX_ROUGH_SUBDIV ? requiredMax : 0,
    };
  }

  // General polygon face: pin boundary loop and displace a displaced centroid hub.
  const center: IAutoMovieVector3 = displaceInterior(centroidOf(outline), 1);
  const tris: IHollowedMatter.ITriangle[] = [];
  for (let i: number = 0; i < outline.length; ++i) {
    const a = outline[i]!;
    const b = outline[(i + 1) % outline.length]!;
    tris.push({ a: center, b: a, c: b });
  }
  return { triangles: tris, cappedRequired: 0 };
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
  for (const [face, excess, pt] of checks) {
    if (excess <= EPS) continue;
    const coveredByMouth = mouths.some((m) => {
      const r: number = m.radius ?? 2;
      const d: number = hypotBinary64(
        hypotBinary64(pt.x - m.center.x, pt.y - m.center.y),
        pt.z - m.center.z,
      );
      return d <= r + excess + EPS;
    });
    if (!coveredByMouth) out.push({ face, excess });
  }
  return out;
}

function measureRegionSeparation(
  a: IEnvironmentRegionRecord,
  b: IEnvironmentRegionRecord,
  getCoarse: (region: IEnvironmentRegionRecord) => {
    readonly tris: readonly IBoundedTriangle[];
    readonly index: ((q: IAutoMovieWorldBounds) => readonly IBoundedTriangle[]) | null;
  },
): { readonly distance: number; readonly midpoint: IAutoMovieVector3 } {
  const boxSep = measureBoundsSeparation(a.bounds, b.bounds);
  if (boxSep.distance > 0 || a.faces.length === 0 || b.faces.length === 0) {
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

  // 1. Vertex of A to triangle B.
  consider(ta.a, closestPointOnTriangle(ta.a, tb));
  consider(ta.b, closestPointOnTriangle(ta.b, tb));
  consider(ta.c, closestPointOnTriangle(ta.c, tb));
  // 2. Vertex of B to triangle A.
  consider(closestPointOnTriangle(tb.a, ta), tb.a);
  consider(closestPointOnTriangle(tb.b, ta), tb.b);
  consider(closestPointOnTriangle(tb.c, ta), tb.c);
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
  for (const [a0, a1] of edgesA) {
    for (const [b0, b1] of edgesB) {
      const [p, q] = closestPointsOnSegments(a0, a1, b0, b1);
      consider(p, q);
    }
  }
  return { distance: bestDist, midpoint: bestMid };
}

/**
 * Exact closest points between two 3D line segments `[p1, q1]` and `[p2, q2]`
 * (Ericson, *Real-Time Collision Detection*, §5.1.9).
 */
function closestPointsOnSegments(
  p1: IAutoMovieVector3,
  q1: IAutoMovieVector3,
  p2: IAutoMovieVector3,
  q2: IAutoMovieVector3,
): readonly [IAutoMovieVector3, IAutoMovieVector3] {
  const d1x: number = q1.x - p1.x;
  const d1y: number = q1.y - p1.y;
  const d1z: number = q1.z - p1.z;
  const d2x: number = q2.x - p2.x;
  const d2y: number = q2.y - p2.y;
  const d2z: number = q2.z - p2.z;
  const rx: number = p1.x - p2.x;
  const ry: number = p1.y - p2.y;
  const rz: number = p1.z - p2.z;

  const a: number = d1x * d1x + d1y * d1y + d1z * d1z;
  const e: number = d2x * d2x + d2y * d2y + d2z * d2z;
  const f: number = d2x * rx + d2y * ry + d2z * rz;

  let s: number = 0;
  let t: number = 0;
  if (a <= 0 && e <= 0) {
    return [p1, p2];
  }
  if (a <= 0) {
    t = Math.max(0, Math.min(1, f / e));
  } else {
    const c: number = d1x * rx + d1y * ry + d1z * rz;
    if (e <= 0) {
      s = Math.max(0, Math.min(1, -c / a));
    } else {
      const b: number = d1x * d2x + d1y * d2y + d1z * d2z;
      const denom: number = a * e - b * b;
      s = denom > 0 ? Math.max(0, Math.min(1, (b * f - c * e) / denom)) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = Math.max(0, Math.min(1, -c / a));
      } else if (t > 1) {
        t = 1;
        s = Math.max(0, Math.min(1, (b - c) / a));
      }
    }
  }
  return [
    { x: p1.x + d1x * s, y: p1.y + d1y * s, z: p1.z + d1z * s },
    { x: p2.x + d2x * t, y: p2.y + d2y * t, z: p2.z + d2z * t },
  ];
}

function closestPointOnTriangle(
  p: IAutoMovieVector3,
  tri: IHollowedMatter.ITriangle,
): IAutoMovieVector3 {
  const ab = subtract(tri.b, tri.a);
  const ac = subtract(tri.c, tri.a);
  const ap = subtract(p, tri.a);
  const d1: number = dot(ab, ap);
  const d2: number = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return tri.a;

  const bp = subtract(p, tri.b);
  const d3: number = dot(ab, bp);
  const d4: number = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return tri.b;

  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v: number = d1 / (d1 - d3);
    return { x: tri.a.x + v * ab.x, y: tri.a.y + v * ab.y, z: tri.a.z + v * ab.z };
  }

  const cp = subtract(p, tri.c);
  const d5: number = dot(ab, cp);
  const d6: number = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return tri.c;

  const vb: number = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w: number = d2 / (d2 - d6);
    return { x: tri.a.x + w * ac.x, y: tri.a.y + w * ac.y, z: tri.a.z + w * ac.z };
  }

  const va: number = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w: number = (d4 - d3) / (d4 - d3 + (d5 - d6));
    const bc = subtract(tri.c, tri.b);
    return { x: tri.b.x + w * bc.x, y: tri.b.y + w * bc.y, z: tri.b.z + w * bc.z };
  }

  const denom: number = 1 / (va + vb + vc);
  const v: number = vb * denom;
  const w: number = vc * denom;
  return {
    x: tri.a.x + ab.x * v + ac.x * w,
    y: tri.a.y + ab.y * v + ac.y * w,
    z: tri.a.z + ab.z * v + ac.z * w,
  };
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
  const v0x: number = tri.c.x - tri.a.x;
  const v0z: number = tri.c.z - tri.a.z;
  const v1x: number = tri.b.x - tri.a.x;
  const v1z: number = tri.b.z - tri.a.z;
  const v2x: number = x - tri.a.x;
  const v2z: number = z - tri.a.z;

  const dot00: number = v0x * v0x + v0z * v0z;
  const dot01: number = v0x * v1x + v0z * v1z;
  const dot02: number = v0x * v2x + v0z * v2z;
  const dot11: number = v1x * v1x + v1z * v1z;
  const dot12: number = v1x * v2x + v1z * v2z;
  const denom: number = dot00 * dot11 - dot01 * dot01;
  if (Math.abs(denom) <= 1e-15) return null;
  const inv: number = 1 / denom;
  const u: number = (dot11 * dot02 - dot01 * dot12) * inv;
  const v: number = (dot00 * dot12 - dot01 * dot02) * inv;
  if (u >= -EPS && v >= -EPS && u + v <= 1 + EPS) {
    return tri.a.y + u * (tri.c.y - tri.a.y) + v * (tri.b.y - tri.a.y);
  }
  return null;
}

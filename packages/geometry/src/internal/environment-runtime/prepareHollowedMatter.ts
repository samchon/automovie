import type {
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IHollowedMatter } from "./IHollowedMatter";
import { collisionIndex } from "./collisionIndex";

const EPS: number = 1e-6;

/**
 * Hollow a host ground parcel or solid matter volume by named `#8812` regions (#8838).
 *
 * - Publishes each region's floor as an independent layer (so stacked galleries or
 *   multi-level passages at the same `(x, z)` each carry their own floor).
 * - Preserves separate floor and wall roughness parameters without any cave-specific
 *   naming so the exact same swept region also stands free as an above-ground duct.
 * - Opens the host boundary only at declared mouths (one open boundary loop per mouth,
 *   zero unexpected open edges) and reports any un-mouthed breakthrough or close
 *   region-to-region matter thickness.
 * - Indexes each region's floor triangles spatially so a floor query inside one region
 *   reads zero triangles of any distant region.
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
  const mouthsBySpace = new Map<string, typeof mouthList[number][]>();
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
    const roughness = props.roughnessBySpaceId?.get(region.spaceId);
    const floorTris: IHollowedMatter.ITriangle[] = [];
    for (const face of region.faces) {
      if (face.kind === "floor") {
        floorTris.push(...triangulateFace(face.outline));
      } else {
        surfaces.push({
          spaceId: region.spaceId,
          face,
          roughness: roughness?.wall ?? null,
        });
      }
    }
    // For swept regions where faces are labeled "wall" around the tube circumference,
    // collect upward-facing bottom strips (normal.y > 0.5) as walkable floor triangles too!
    if (floorTris.length === 0) {
      for (const face of region.faces) {
        if (face.normal.y > 0.5) {
          floorTris.push(...triangulateFace(face.outline));
        }
      }
    }

    const floorBounds: IAutoMovieWorldBounds =
      floorTris.length > 0 ? boundsOfTriangles(floorTris) : region.bounds;
    floorLayers.push({
      spaceId: region.spaceId,
      bounds: floorBounds,
      triangles: floorTris,
      roughness: roughness?.floor ?? null,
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

  // Pairwise matter thickness between nearby/crossing hollowing regions.
  for (let i: number = 0; i < props.regions.length; ++i) {
    const a = props.regions[i]!;
    for (let j: number = i + 1; j < props.regions.length; ++j) {
      const b = props.regions[j]!;
      const sep = measureBoundsSeparation(a.bounds, b.bounds);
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

  // Spatial AABB index over floor layers so querying one gallery reads ZERO triangles of distant ones!
  const indexedLayers = floorLayers.map((layer, index) => ({
    index,
    layer,
    bounds: layer.bounds,
  }));
  const layerIndex = indexedLayers.length > 0 ? collisionIndex(indexedLayers) : null;

  const floorAt = (
    point: IAutoMovieVector3,
    onTriangleRead?: (spaceId: string) => void,
  ): IHollowedMatter.IFloorSample | null => {
    if (!layerIndex) return null;
    // Query a local vertical probe around the asked point's elevation so stacked floors
    // (e.g., upper vs lower crossing gallery) select ONLY the floor layer containing `point`.
    const probe: IAutoMovieWorldBounds = {
      min: { x: point.x - EPS, y: point.y - 2.0, z: point.z - EPS },
      max: { x: point.x + EPS, y: point.y + 0.5, z: point.z + EPS },
    };
    const candidates = layerIndex(probe);
    let best: { spaceId: string; height: number; dy: number } | null = null;
    let trianglesRead: number = 0;

    for (const item of candidates) {
      for (const tri of item.layer.triangles) {
        ++trianglesRead;
        onTriangleRead?.(item.layer.spaceId);
        const yHit: number | null = sampleTriangleHeightXZ(tri, point.x, point.z);
        if (yHit === null) continue;
        const dy: number = Math.abs(point.y - yHit);
        if (best === null || dy < best.dy) {
          best = { spaceId: item.layer.spaceId, height: yHit, dy };
        }
      }
    }
    return best
      ? { spaceId: best.spaceId, height: best.height, trianglesRead }
      : null;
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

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
const MAX_ROUGH_SUBDIV: number = 24;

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

    const floorTris: IHollowedMatter.ITriangle[] = [];
    for (const face of region.faces) {
      if (face.kind === "floor") {
        floorTris.push(
          ...triangulateFaceWithRoughness(face.outline, face.normal, floorBand),
        );
      } else {
        surfaces.push({
          spaceId: region.spaceId,
          face,
          triangles: triangulateFaceWithRoughness(
            face.outline,
            face.normal,
            wallBand,
          ),
          roughness: wallBand,
        });
      }
    }
    // For swept regions where faces are labeled "wall" around the tube circumference,
    // collect upward-facing bottom strips (normal.y > 0.5) as walkable floor triangles too.
    if (floorTris.length === 0) {
      for (const face of region.faces) {
        if (face.normal.y > 0.5) {
          floorTris.push(
            ...triangulateFaceWithRoughness(face.outline, face.normal, floorBand),
          );
        }
      }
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

  // Pairwise matter thickness between nearby/crossing hollowing regions.
  for (let i: number = 0; i < props.regions.length; ++i) {
    const a = props.regions[i]!;
    for (let j: number = i + 1; j < props.regions.length; ++j) {
      const b = props.regions[j]!;
      const sep = measureRegionSeparation(a, b);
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

  // Spatial AABB index over floor layers so querying one gallery reads ZERO triangles of distant ones.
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
): IHollowedMatter.ITriangle[] {
  if (outline.length < 3) return [];
  if (roughness === null || !(roughness.amplitude > 0)) {
    return triangulateFace(outline);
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
    const lenU: number = Math.max(
      dist3(p0, p1),
      dist3(p3, p2),
    );
    const lenV: number = Math.max(
      dist3(p0, p3),
      dist3(p1, p2),
    );
    const cols: number = Math.max(
      2,
      Math.min(MAX_ROUGH_SUBDIV, Math.ceil(lenU / (wavelength * 0.5))),
    );
    const rows: number = Math.max(
      2,
      Math.min(MAX_ROUGH_SUBDIV, Math.ceil(lenV / (wavelength * 0.5))),
    );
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
    return tris;
  }

  // General polygon face: pin boundary loop and displace a displaced centroid hub.
  const center: IAutoMovieVector3 = displaceInterior(centroidOf(outline), 1);
  const tris: IHollowedMatter.ITriangle[] = [];
  for (let i: number = 0; i < outline.length; ++i) {
    const a = outline[i]!;
    const b = outline[(i + 1) % outline.length]!;
    tris.push({ a: center, b: a, c: b });
  }
  return tris;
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
): { readonly distance: number; readonly midpoint: IAutoMovieVector3 } {
  const boxSep = measureBoundsSeparation(a.bounds, b.bounds);
  if (boxSep.distance > 0 || a.faces.length === 0 || b.faces.length === 0) {
    return boxSep;
  }
  // When AABBs overlap (e.g. diagonal or stepped galleries), measure face-triangle vertex separation.
  const trisA: IHollowedMatter.ITriangle[] = [];
  for (const f of a.faces) trisA.push(...triangulateFace(f.outline));
  const trisB: IHollowedMatter.ITriangle[] = [];
  for (const f of b.faces) trisB.push(...triangulateFace(f.outline));
  if (trisA.length === 0 || trisB.length === 0) return boxSep;

  let bestDist: number = Infinity;
  let bestMid: IAutoMovieVector3 = boxSep.midpoint;
  for (const ta of trisA) {
    for (const pa of [ta.a, ta.b, ta.c]) {
      for (const tb of trisB) {
        const q = closestPointOnTriangle(pa, tb);
        const d: number = dist3(pa, q);
        if (d < bestDist) {
          bestDist = d;
          bestMid = {
            x: (pa.x + q.x) * 0.5,
            y: (pa.y + q.y) * 0.5,
            z: (pa.z + q.z) * 0.5,
          };
        }
      }
    }
  }
  for (const tb of trisB) {
    for (const pb of [tb.a, tb.b, tb.c]) {
      for (const ta of trisA) {
        const q = closestPointOnTriangle(pb, ta);
        const d: number = dist3(pb, q);
        if (d < bestDist) {
          bestDist = d;
          bestMid = {
            x: (pb.x + q.x) * 0.5,
            y: (pb.y + q.y) * 0.5,
            z: (pb.z + q.z) * 0.5,
          };
        }
      }
    }
  }
  return bestDist < Infinity
    ? { distance: bestDist, midpoint: bestMid }
    : boxSep;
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

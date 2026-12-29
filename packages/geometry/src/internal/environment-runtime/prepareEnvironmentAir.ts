import type {
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieMedium,
  IAutoMovieVector2,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { expBinary64 } from "../binary64/binary64Operations/expBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { inPlanarRegion } from "../planar-region/inPlanarRegion";
import { inverse, preparePoint } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentAirQuery } from "./IEnvironmentAirQuery";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { collisionIndex } from "./collisionIndex";
import { regionAtPoint } from "./regionAtPoint";

const EPS: number = 1e-9;

interface IPreparedAirRegion {
  readonly record: IEnvironmentRegionRecord;
  readonly bounds: IAutoMovieWorldBounds;
  readonly toLocal: (p: IAutoMovieVector3) => IAutoMovieVector3;
  readonly toLocalDir: (v: IAutoMovieVector3) => IAutoMovieVector3;
  readonly resolvedMedium: IAutoMovieMedium | null;
  readonly hasCeilingCover: boolean;
  readonly covered: boolean;
  readonly precipitation: IAutoMovieEnvironmentEnclosed.IAir["precipitation"] | null;
  readonly portalReach: number;
  readonly ancestors: ReadonlySet<string>;
}

interface IPreparedPortalSpill {
  readonly id: string;
  readonly spaceId: string;
  readonly medium: IAutoMovieMedium;
  readonly bounds: IAutoMovieWorldBounds;
  readonly origin: IAutoMovieVector3;
  readonly reach: number;
}

/**
 * Prepare region-bounded air medium and falling precipitation queries (#8831).
 *
 * - Regions own their air; a region declaring `inside` inherits its parent's air
 *   unless it states its own (`medium: null` explicitly clears an enclosing medium).
 * - Undeclared overlaps follow declaration order (earliest `declarationIndex`).
 * - Media end at region walls and spill across open portals only up to `portalReach`
 *   (closed opaque portals add zero spill).
 * - Spatial AABB pruning keeps regions visited along one line of sight constant as
 *   distant regions grow from N to 2N.
 */
export function prepareEnvironmentAir(props: {
  readonly regions: readonly IEnvironmentRegionRecord[];
  readonly portals?: readonly (IAutoMovieEnvironmentRouteGraph.IPortal & {
    readonly open?: boolean;
  })[];
  readonly ambientMedium?: IAutoMovieMedium | null;
  readonly ambientPrecipitation?: IAutoMovieEnvironmentEnclosed.IAir["precipitation"] | null;
}): IEnvironmentAirQuery {
  const faults: EnvironmentFault[] = [];
  const byPath = new Map<string, IEnvironmentRegionRecord>();
  const bySpaceId = new Map<string, IEnvironmentRegionRecord>();
  for (const r of props.regions) {
    byPath.set(r.path.join("/"), r);
    bySpaceId.set(r.spaceId, r);
  }

  const resolveParent = (
    r: IEnvironmentRegionRecord,
  ): IEnvironmentRegionRecord | undefined => {
    if (!r.inside) return undefined;
    return byPath.get(r.inside.join("/")) ?? bySpaceId.get(r.inside.join("/"));
  };

  const resolveMedium = (
    r: IEnvironmentRegionRecord,
    visiting: Set<string>,
  ): IAutoMovieMedium | null => {
    if (r.air && r.air.medium !== undefined) {
      return r.air.medium;
    }
    if (visiting.has(r.spaceId)) return props.ambientMedium ?? null;
    visiting.add(r.spaceId);
    const parent = resolveParent(r);
    if (parent) return resolveMedium(parent, visiting);
    return props.ambientMedium ?? null;
  };

  const prepared: IPreparedAirRegion[] = [];
  const preparedBySpaceId = new Map<string, IPreparedAirRegion>();

  for (const record of props.regions) {
    const ancestors = new Set<string>();
    let cur: IEnvironmentRegionRecord | undefined = resolveParent(record);
    while (cur && !ancestors.has(cur.spaceId)) {
      ancestors.add(cur.spaceId);
      cur = resolveParent(cur);
    }

    const resolvedMedium = resolveMedium(record, new Set());
    if (resolvedMedium?.within !== undefined && record.planOuter !== undefined) {
      faults.push(
        new EnvironmentFault(
          ["regions", record.spaceId, "air", "medium"],
          `Region "${record.spaceId}" medium volume with ellipsoid bounds is simplified to region bounds by the renderer`,
        ),
      );
    }

    const hasCeilingCover: boolean =
      record.enclosed || record.faces.some((f) => f.kind === "ceiling");
    const covered: boolean = record.air?.covered ?? hasCeilingCover;
    const precipitation: IAutoMovieEnvironmentEnclosed.IAir["precipitation"] | null =
      covered
        ? null
        : (record.air?.precipitation ?? props.ambientPrecipitation ?? null);
    const portalReach: number =
      record.air?.portalReach !== undefined && record.air.portalReach > 0
        ? record.air.portalReach
        : 0;

    const inv = inverse(record.frame);
    const toLocal = preparePoint(inv);
    const toLocalDir = (v: IAutoMovieVector3): IAutoMovieVector3 =>
      rotateVector(inv.rotation, v);

    const item: IPreparedAirRegion = {
      record,
      bounds: record.bounds,
      toLocal,
      toLocalDir,
      resolvedMedium,
      hasCeilingCover,
      covered,
      precipitation,
      portalReach,
      ancestors,
    };
    prepared.push(item);
    preparedBySpaceId.set(record.spaceId, item);
  }

  // Open portal spill volumes (closed portals add zero spill!).
  const spills: IPreparedPortalSpill[] = [];
  for (const portal of props.portals ?? []) {
    if (portal.open === false) continue;
    const owner = preparedBySpaceId.get(portal.spaceId);
    if (!owner || !owner.resolvedMedium || owner.portalReach <= EPS) continue;
    const reach: number = owner.portalReach;
    const c = portal.frame.position;
    spills.push({
      id: portal.id,
      spaceId: owner.record.spaceId,
      medium: owner.resolvedMedium,
      origin: c,
      reach,
      bounds: {
        min: { x: c.x - reach, y: c.y - reach, z: c.z - reach },
        max: { x: c.x + reach, y: c.y + reach, z: c.z + reach },
      },
    });
  }

  const regionIndex = prepared.length > 0 ? collisionIndex(prepared) : null;
  const spillIndex = spills.length > 0 ? collisionIndex(spills) : null;

  const chooseRegionAt = (
    candidates: readonly IPreparedAirRegion[],
    point: IAutoMovieVector3,
    onRegionVisited?: (spaceId: string) => void,
  ): IPreparedAirRegion | null => {
    const hits: IPreparedAirRegion[] = [];
    for (const c of candidates) {
      onRegionVisited?.(c.record.spaceId);
      if (pointInBounds(point, c.bounds) && regionAtPoint([c.record], point) !== null) {
        hits.push(c);
      }
    }
    if (hits.length === 0) return null;
    if (hits.length === 1) return hits[0]!;

    // Inner `inside` regions always override their enclosing ancestors;
    // undeclared overlaps resolve to earliest declarationIndex (#8812 / #8831).
    let winner: IPreparedAirRegion = hits[0]!;
    for (let i: number = 1; i < hits.length; ++i) {
      const next = hits[i]!;
      if (next.ancestors.has(winner.record.spaceId)) {
        winner = next;
      } else if (winner.ancestors.has(next.record.spaceId)) {
        // keep inner winner
      } else if (next.record.declarationIndex < winner.record.declarationIndex) {
        winner = next;
      }
    }
    return winner;
  };

  const mediumAt = (
    point: IAutoMovieVector3,
    onRegionVisited?: (spaceId: string) => void,
  ): { readonly spaceId: string | null; readonly medium: IAutoMovieMedium | null } => {
    const queryBox: IAutoMovieWorldBounds = { min: point, max: point };
    const candidates = regionIndex ? regionIndex(queryBox) : [];
    const hit = chooseRegionAt(candidates, point, onRegionVisited);
    if (hit !== null && hit.resolvedMedium !== null) {
      return { spaceId: hit.record.spaceId, medium: hit.resolvedMedium };
    }
    if (spillIndex !== null) {
      for (const spill of spillIndex(queryBox)) {
        if (hit !== null && spill.spaceId === hit.record.spaceId) continue;
        const d: number = hypotBinary64(
          hypotBinary64(point.x - spill.origin.x, point.y - spill.origin.y),
          point.z - spill.origin.z,
        );
        if (d <= spill.reach + EPS) {
          return { spaceId: spill.spaceId, medium: spill.medium };
        }
      }
    }
    if (hit !== null) {
      return { spaceId: hit.record.spaceId, medium: hit.resolvedMedium };
    }
    return { spaceId: null, medium: props.ambientMedium ?? null };
  };

  const mediaFor = (
    cameraPoint: IAutoMovieVector3,
  ): readonly {
    readonly spaceId: string | null;
    readonly bounds: IAutoMovieWorldBounds | null;
    readonly medium: IAutoMovieMedium;
  }[] => {
    const queryBox: IAutoMovieWorldBounds = { min: cameraPoint, max: cameraPoint };
    const candidates = regionIndex ? regionIndex(queryBox) : [];
    const hit = chooseRegionAt(candidates, cameraPoint);
    if (hit !== null && hit.resolvedMedium !== null) {
      return [{ spaceId: hit.record.spaceId, bounds: hit.bounds, medium: hit.resolvedMedium }];
    }
    if (spillIndex !== null) {
      for (const spill of spillIndex(queryBox)) {
        if (hit !== null && spill.spaceId === hit.record.spaceId) continue;
        const d: number = hypotBinary64(
          hypotBinary64(cameraPoint.x - spill.origin.x, cameraPoint.y - spill.origin.y),
          cameraPoint.z - spill.origin.z,
        );
        if (d <= spill.reach + EPS) {
          return [{ spaceId: spill.spaceId, bounds: spill.bounds, medium: spill.medium }];
        }
      }
    }
    if (hit !== null) return [];
    return props.ambientMedium
      ? [{ spaceId: null, bounds: null, medium: props.ambientMedium }]
      : [];
  };

  const precipitationAt = (
    point: IAutoMovieVector3,
  ): IAutoMovieEnvironmentEnclosed.IAir["precipitation"] | null => {
    const queryBox: IAutoMovieWorldBounds = { min: point, max: point };
    const candidates = regionIndex ? regionIndex(queryBox) : [];
    const hit = chooseRegionAt(candidates, point);
    if (hit !== null) {
      return hit.covered ? null : hit.precipitation;
    }
    // Check whether any covered region sits directly overhead (roof cover over an open porch).
    if (regionIndex !== null) {
      const column: IAutoMovieWorldBounds = {
        min: { x: point.x, y: point.y, z: point.z },
        max: { x: point.x, y: 1e6, z: point.z },
      };
      for (const above of regionIndex(column)) {
        if (!above.covered) continue;
        if (above.record.bounds.max.y < point.y - EPS) continue;
        const local = above.toLocal(point);
        if (
          above.record.planOuter &&
          inPlanarRegion(
            { x: local.x, y: local.z },
            { outer: above.record.planOuter, holes: above.record.planHoles },
          )
        ) {
          return null;
        }
      }
    }
    return props.ambientPrecipitation ?? null;
  };

  const intervalsAlongRay = (
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    onRegionVisited?: (spaceId: string) => void,
  ): IEnvironmentAirQuery.IRayAnswer => {
    const dx: number = to.x - from.x;
    const dy: number = to.y - from.y;
    const dz: number = to.z - from.z;
    const length: number = hypotBinary64(hypotBinary64(dx, dy), dz);
    if (length <= EPS) {
      return { intervals: [], length: 0, transmittance: 1, regionsVisited: 0 };
    }
    const dir: IAutoMovieVector3 = { x: dx / length, y: dy / length, z: dz / length };
    const rayBox: IAutoMovieWorldBounds = {
      min: {
        x: Math.min(from.x, to.x),
        y: Math.min(from.y, to.y),
        z: Math.min(from.z, to.z),
      },
      max: {
        x: Math.max(from.x, to.x),
        y: Math.max(from.y, to.y),
        z: Math.max(from.z, to.z),
      },
    };

    // Prune distant regions using the spatial AABB index + exact 3D ray-slab test.
    const broadCandidates = regionIndex ? regionIndex(rayBox) : [];
    const activeCandidates: IPreparedAirRegion[] = [];
    const splitPoints: number[] = [0, length];
    let regionsVisited: number = 0;

    for (const candidate of broadCandidates) {
      const slab = intersectRayBox(from, dir, length, candidate.bounds);
      if (slab === null) continue;
      ++regionsVisited;
      onRegionVisited?.(candidate.record.spaceId);
      activeCandidates.push(candidate);
      collectRegionRaySplits(candidate, from, dir, length, splitPoints);
    }

    const activeSpills: IPreparedPortalSpill[] = [];
    for (const spill of spillIndex ? spillIndex(rayBox) : []) {
      const hit = intersectRaySphere(from, dir, length, spill.origin, spill.reach);
      if (hit === null) continue;
      activeSpills.push(spill);
      splitPoints.push(hit[0], hit[1]);
    }

    splitPoints.sort((a, b) => a - b);
    const uniqueSplits: number[] = [];
    for (const t of splitPoints) {
      const clamped: number = Math.max(0, Math.min(length, t));
      if (
        uniqueSplits.length === 0 ||
        clamped - uniqueSplits[uniqueSplits.length - 1]! > EPS
      ) {
        uniqueSplits.push(clamped);
      }
    }

    const intervals: IEnvironmentAirQuery.IInterval[] = [];
    for (let i: number = 0; i + 1 < uniqueSplits.length; ++i) {
      const t0: number = uniqueSplits[i]!;
      const t1: number = uniqueSplits[i + 1]!;
      if (t1 - t0 <= EPS) continue;
      const midT: number = (t0 + t1) * 0.5;
      const mid: IAutoMovieVector3 = {
        x: from.x + dir.x * midT,
        y: from.y + dir.y * midT,
        z: from.z + dir.z * midT,
      };

      const regionHit = chooseRegionAt(activeCandidates, mid);
      let spaceId: string | null = null;
      let medium: IAutoMovieMedium | null = props.ambientMedium ?? null;
      if (regionHit !== null && regionHit.resolvedMedium !== null) {
        spaceId = regionHit.record.spaceId;
        medium = regionHit.resolvedMedium;
      } else {
        let spilled: boolean = false;
        for (const spill of activeSpills) {
          if (regionHit !== null && spill.spaceId === regionHit.record.spaceId) continue;
          const d: number = hypotBinary64(
            hypotBinary64(mid.x - spill.origin.x, mid.y - spill.origin.y),
            mid.z - spill.origin.z,
          );
          if (d <= spill.reach + EPS) {
            spaceId = spill.spaceId;
            medium = spill.medium;
            spilled = true;
            break;
          }
        }
        if (!spilled && regionHit !== null) {
          spaceId = regionHit.record.spaceId;
          medium = regionHit.resolvedMedium;
        }
      }

      const prev = intervals[intervals.length - 1];
      if (prev && prev.spaceId === spaceId && prev.medium === medium) {
        intervals[intervals.length - 1] = {
          start: prev.start,
          end: t1,
          spaceId,
          medium,
        };
      } else {
        intervals.push({ start: t0, end: t1, spaceId, medium });
      }
    }

    let opticalDepth: number = 0;
    for (const seg of intervals) {
      if (seg.medium === null) continue;
      const coeff: number = seg.medium.scattering + seg.medium.absorption;
      if (coeff > 0) {
        opticalDepth += coeff * (seg.end - seg.start);
      }
    }
    const transmittance: number = opticalDepth > 0 ? expBinary64(-opticalDepth) : 1;

    return { intervals, length, transmittance, regionsVisited };
  };

  return { intervalsAlongRay, mediumAt, mediaFor, precipitationAt, faults };
}

function pointInBounds(
  p: IAutoMovieVector3,
  b: IAutoMovieWorldBounds,
): boolean {
  return (
    p.x >= b.min.x - EPS &&
    p.x <= b.max.x + EPS &&
    p.y >= b.min.y - EPS &&
    p.y <= b.max.y + EPS &&
    p.z >= b.min.z - EPS &&
    p.z <= b.max.z + EPS
  );
}

function intersectRayBox(
  origin: IAutoMovieVector3,
  dir: IAutoMovieVector3,
  maxT: number,
  bounds: IAutoMovieWorldBounds,
): readonly [number, number] | null {
  let tMin: number = 0;
  let tMax: number = maxT;
  const axes: readonly [number, number, number, number][] = [
    [origin.x, dir.x, bounds.min.x, bounds.max.x],
    [origin.y, dir.y, bounds.min.y, bounds.max.y],
    [origin.z, dir.z, bounds.min.z, bounds.max.z],
  ];
  for (const [o, d, lo, hi] of axes) {
    if (Math.abs(d) <= EPS) {
      if (o < lo - EPS || o > hi + EPS) return null;
    } else {
      let t0: number = (lo - o) / d;
      let t1: number = (hi - o) / d;
      if (t0 > t1) {
        const tmp: number = t0;
        t0 = t1;
        t1 = tmp;
      }
      if (t0 > tMin) tMin = t0;
      if (t1 < tMax) tMax = t1;
      if (tMin > tMax + EPS) return null;
    }
  }
  return [Math.max(0, tMin), Math.min(maxT, tMax)];
}

function intersectRaySphere(
  origin: IAutoMovieVector3,
  dir: IAutoMovieVector3,
  maxT: number,
  center: IAutoMovieVector3,
  radius: number,
): readonly [number, number] | null {
  const ox: number = origin.x - center.x;
  const oy: number = origin.y - center.y;
  const oz: number = origin.z - center.z;
  const b: number = ox * dir.x + oy * dir.y + oz * dir.z;
  const c: number = ox * ox + oy * oy + oz * oz - radius * radius;
  const disc: number = b * b - c;
  if (disc < 0) return null;
  const root: number = Math.sqrt(disc);
  const t0: number = -b - root;
  const t1: number = -b + root;
  if (t1 < 0 || t0 > maxT) return null;
  return [Math.max(0, t0), Math.min(maxT, t1)];
}

function collectRegionRaySplits(
  candidate: IPreparedAirRegion,
  worldOrigin: IAutoMovieVector3,
  worldDir: IAutoMovieVector3,
  maxT: number,
  out: number[],
): void {
  const origin = candidate.toLocal(worldOrigin);
  const dir = candidate.toLocalDir(worldDir);
  const { planOuter, planHoles, yRange } = candidate.record;

  if (planOuter && yRange) {
    // Intersect horizontal ceiling/floor planes y = yRange[0], yRange[1].
    if (Math.abs(dir.y) > EPS) {
      for (const yPlane of yRange) {
        const t: number = (yPlane - origin.y) / dir.y;
        if (t > 0 && t < maxT) out.push(t);
      }
    }
    // Intersect every vertical wall edge of outer and hole rings in XZ.
    const rings: readonly (readonly IAutoMovieVector2[])[] = [
      planOuter,
      ...(planHoles ?? []),
    ];
    for (const ring of rings) {
      for (let i: number = 0; i < ring.length; ++i) {
        const a: IAutoMovieVector2 = ring[i]!;
        const b: IAutoMovieVector2 = ring[(i + 1) % ring.length]!;
        const ex: number = b.x - a.x;
        const ez: number = b.y - a.y;
        const denom: number = dir.x * ez - dir.z * ex;
        if (Math.abs(denom) <= EPS) continue;
        const qx: number = a.x - origin.x;
        const qz: number = a.y - origin.z;
        const t: number = (qx * ez - qz * ex) / denom;
        const u: number = (qx * dir.z - qz * dir.x) / denom;
        if (t > 0 && t < maxT && u >= -EPS && u <= 1 + EPS) {
          out.push(t);
        }
      }
    }
    return;
  }

  // General face-plane intersection for swept/non-extruded regions.
  for (const face of candidate.record.faces) {
    if (face.outline.length < 3) continue;
    const n = face.normal;
    const denom: number = worldDir.x * n.x + worldDir.y * n.y + worldDir.z * n.z;
    if (Math.abs(denom) <= EPS) continue;
    const p0 = face.outline[0]!;
    const num: number =
      (p0.x - worldOrigin.x) * n.x +
      (p0.y - worldOrigin.y) * n.y +
      (p0.z - worldOrigin.z) * n.z;
    const t: number = num / denom;
    if (t > 0 && t < maxT) out.push(t);
  }
}

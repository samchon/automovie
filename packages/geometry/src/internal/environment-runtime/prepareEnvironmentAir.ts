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
import { weldDistance } from "../mesh-topology/weldDistance";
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
  readonly index: number;
  readonly record: IEnvironmentRegionRecord;
  readonly bounds: IAutoMovieWorldBounds;
  readonly toLocal: (p: IAutoMovieVector3) => IAutoMovieVector3;
  readonly toLocalDir: (v: IAutoMovieVector3) => IAutoMovieVector3;
  readonly resolvedMedium: IAutoMovieMedium | null;
  readonly hasCeilingCover: boolean;
  readonly covered: boolean;
  readonly precipitation: IAutoMovieEnvironmentEnclosed.IAir["precipitation"] | null;
  readonly portalReach: number;
  readonly tin: number;
  readonly tout: number;
}

interface IPreparedPortalSpill {
  readonly index: number;
  readonly id: string;
  readonly spaceId: string;
  readonly medium: IAutoMovieMedium;
  readonly bounds: IAutoMovieWorldBounds;
  readonly origin: IAutoMovieVector3;
  readonly reach: number;
}

interface ISweepEvent {
  readonly t: number;
  readonly delta: 1 | -1;
  readonly kind: "region" | "spill";
  readonly region?: IPreparedAirRegion;
  readonly spill?: IPreparedPortalSpill;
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
  const count: number = props.regions.length;
  const byPath = new Map<string, number>();
  const bySpaceId = new Map<string, number>();
  for (let i: number = 0; i < count; ++i) {
    const r = props.regions[i]!;
    byPath.set(r.path.join("/"), i);
    bySpaceId.set(r.spaceId, i);
  }

  // Build parent pointers in O(N) and break cycles so the remaining links form a valid forest.
  const rawParent: number[] = new Array<number>(count).fill(-1);
  for (let i: number = 0; i < count; ++i) {
    const r = props.regions[i]!;
    if (!r.inside) continue;
    const key: string = r.inside.join("/");
    const p: number | undefined = byPath.get(key) ?? bySpaceId.get(key);
    if (p !== undefined && p !== i) rawParent[i] = p;
  }

  const color: number[] = new Array<number>(count).fill(0); // 0=unvisited, 1=visiting, 2=done
  const treeParent: number[] = new Array<number>(count).fill(-1);
  for (let i: number = 0; i < count; ++i) {
    if (color[i] !== 0) continue;
    const path: number[] = [];
    let cur: number = i;
    while (cur !== -1 && color[cur] === 0) {
      color[cur] = 1;
      path.push(cur);
      cur = rawParent[cur]!;
    }
    if (cur !== -1 && color[cur] === 1) {
      // Break cycle edge cleanly at the back-edge node so forest Euler tour stays exact.
      const last: number = path[path.length - 1]!;
      treeParent[last] = -1;
      for (let k: number = 0; k < path.length - 1; ++k) {
        treeParent[path[k]!] = rawParent[path[k]!]!;
      }
    } else {
      for (const node of path) treeParent[node] = rawParent[node]!;
    }
    for (const node of path) color[node] = 2;
  }

  // Build forest adjacency and assign Euler-tour DFS timestamps (O(N) memory, O(1) ancestor test).
  const children: number[][] = Array.from({ length: count }, () => []);
  const roots: number[] = [];
  for (let i: number = 0; i < count; ++i) {
    const p: number = treeParent[i]!;
    if (p === -1) roots.push(i);
    else children[p]!.push(i);
  }
  const tin: number[] = new Array<number>(count).fill(0);
  const tout: number[] = new Array<number>(count).fill(0);
  let timer: number = 0;
  for (const root of roots) {
    const stack: { readonly node: number; childIdx: number }[] = [{ node: root, childIdx: 0 }];
    tin[root] = ++timer;
    while (stack.length > 0) {
      const top = stack[stack.length - 1]!;
      const kids = children[top.node]!;
      if (top.childIdx < kids.length) {
        const next: number = kids[top.childIdx++]!;
        tin[next] = ++timer;
        stack.push({ node: next, childIdx: 0 });
      } else {
        tout[top.node] = timer;
        stack.pop();
      }
    }
  }

  // Memoize inherited air medium once per region in O(N) total with cycle guard.
  const ambient: IAutoMovieMedium | null = props.ambientMedium ?? null;
  const mediumMemo: (IAutoMovieMedium | null | undefined)[] = new Array(count).fill(undefined);
  const resolveMediumAt = (startIdx: number): IAutoMovieMedium | null => {
    const cached = mediumMemo[startIdx];
    if (cached !== undefined) return cached;
    const chain: number[] = [];
    const seen = new Set<number>();
    let cur: number = startIdx;
    let resolved: IAutoMovieMedium | null = ambient;
    while (cur !== -1) {
      const memo = mediumMemo[cur];
      if (memo !== undefined) {
        resolved = memo;
        break;
      }
      if (seen.has(cur)) {
        resolved = ambient;
        break;
      }
      seen.add(cur);
      const r = props.regions[cur]!;
      if (r.air && r.air.medium !== undefined) {
        resolved = r.air.medium;
        mediumMemo[cur] = resolved;
        break;
      }
      chain.push(cur);
      cur = rawParent[cur]!;
    }
    for (const idx of chain) mediumMemo[idx] = resolved;
    return resolved;
  };

  const prepared: IPreparedAirRegion[] = [];
  const preparedBySpaceId = new Map<string, IPreparedAirRegion>();
  let maxCoverY: number = -Infinity;

  for (let i: number = 0; i < count; ++i) {
    const record = props.regions[i]!;
    const resolvedMedium = resolveMediumAt(i);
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
    if (covered && record.bounds.max.y > maxCoverY) {
      maxCoverY = record.bounds.max.y;
    }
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
      index: i,
      record,
      bounds: record.bounds,
      toLocal,
      toLocalDir,
      resolvedMedium,
      hasCeilingCover,
      covered,
      precipitation,
      portalReach,
      tin: tin[i]!,
      tout: tout[i]!,
    };
    prepared.push(item);
    preparedBySpaceId.set(record.spaceId, item);
  }

  // Open portal spill volumes (closed portals add zero spill!).
  const spills: IPreparedPortalSpill[] = [];
  for (const portal of props.portals ?? []) {
    if (portal.open === false) continue;
    const owner = preparedBySpaceId.get(portal.spaceId);
    if (!owner || !owner.resolvedMedium || !(owner.portalReach > 0)) continue;
    const reach: number = owner.portalReach;
    const c = portal.frame.position;
    spills.push({
      index: spills.length,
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

  const isAncestor = (anc: IPreparedAirRegion, desc: IPreparedAirRegion): boolean =>
    anc.index !== desc.index && anc.tin < desc.tin && desc.tout <= anc.tout;

  /**
   * Order-independent region priority: eliminate every hit that has an active descendant
   * in the hit set, then choose the surviving innermost hit with earliest `declarationIndex`.
   */
  const pickWinningRegion = (
    hits: readonly IPreparedAirRegion[],
  ): IPreparedAirRegion | null => {
    if (hits.length === 0) return null;
    if (hits.length === 1) return hits[0]!;
    let winner: IPreparedAirRegion | null = null;
    for (let i: number = 0; i < hits.length; ++i) {
      const candidate = hits[i]!;
      let hasDescendant: boolean = false;
      for (let j: number = 0; j < hits.length; ++j) {
        if (i !== j && isAncestor(candidate, hits[j]!)) {
          hasDescendant = true;
          break;
        }
      }
      if (hasDescendant) continue;
      if (
        winner === null ||
        candidate.record.declarationIndex < winner.record.declarationIndex
      ) {
        winner = candidate;
      }
    }
    return winner;
  };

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
    return pickWinningRegion(hits);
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
        if (d <= spill.reach + weldDistance(1 + spill.reach)) {
          return { spaceId: spill.spaceId, medium: spill.medium };
        }
      }
    }
    if (hit !== null) {
      return { spaceId: hit.record.spaceId, medium: hit.resolvedMedium };
    }
    return { spaceId: null, medium: ambient };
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
        if (d <= spill.reach + weldDistance(1 + spill.reach)) {
          return [{ spaceId: spill.spaceId, bounds: spill.bounds, medium: spill.medium }];
        }
      }
    }
    if (hit !== null) return [];
    return ambient
      ? [{ spaceId: null, bounds: null, medium: ambient }]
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
    // Check whether any covered region sits directly overhead without fixed upper-Y clamp.
    if (regionIndex !== null && point.y <= maxCoverY) {
      const column: IAutoMovieWorldBounds = {
        min: { x: point.x, y: point.y, z: point.z },
        max: { x: point.x, y: maxCoverY, z: point.z },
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
    if (!(length > 0)) {
      return { intervals: [], length: 0, transmittance: 1, regionsVisited: 0 };
    }
    const dir: IAutoMovieVector3 = { x: dx / length, y: dy / length, z: dz / length };
    const spanEps: number = length * 1e-12;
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

    // Prune distant regions using the spatial AABB index + exact 3D ray-slab test,
    // and emit per-region enter/exit sweep events so interval resolution is O(K log K).
    const broadCandidates = regionIndex ? regionIndex(rayBox) : [];
    const events: ISweepEvent[] = [];
    let regionsVisited: number = 0;

    for (const candidate of broadCandidates) {
      const slab = intersectRayBox(from, dir, length, candidate.bounds);
      if (slab === null) continue;
      ++regionsVisited;
      onRegionVisited?.(candidate.record.spaceId);
      const spans = collectRegionRaySpans(candidate, from, dir, slab[0], slab[1], spanEps);
      for (const [t0, t1] of spans) {
        events.push(
          { t: t0, delta: 1, kind: "region", region: candidate },
          { t: t1, delta: -1, kind: "region", region: candidate },
        );
      }
    }

    for (const spill of spillIndex ? spillIndex(rayBox) : []) {
      const hit = intersectRaySphere(from, dir, length, spill.origin, spill.reach);
      if (hit === null || !(hit[1] - hit[0] > spanEps)) continue;
      events.push(
        { t: hit[0], delta: 1, kind: "spill", spill },
        { t: hit[1], delta: -1, kind: "spill", spill },
      );
    }

    events.sort((a, b) => (a.t !== b.t ? a.t - b.t : a.delta - b.delta));

    const activeRegions = new Set<IPreparedAirRegion>();
    const activeSpills = new Set<IPreparedPortalSpill>();
    const intervals: IEnvironmentAirQuery.IInterval[] = [];

    const appendInterval = (t0: number, t1: number): void => {
      if (!(t1 - t0 > spanEps)) return;
      const regionHit = pickWinningRegion([...activeRegions]);
      let spaceId: string | null = null;
      let medium: IAutoMovieMedium | null = ambient;
      if (regionHit !== null && regionHit.resolvedMedium !== null) {
        spaceId = regionHit.record.spaceId;
        medium = regionHit.resolvedMedium;
      } else {
        let bestSpill: IPreparedPortalSpill | null = null;
        for (const spill of activeSpills) {
          if (regionHit !== null && spill.spaceId === regionHit.record.spaceId) continue;
          if (bestSpill === null || spill.index < bestSpill.index) {
            bestSpill = spill;
          }
        }
        if (bestSpill !== null) {
          spaceId = bestSpill.spaceId;
          medium = bestSpill.medium;
        } else if (regionHit !== null) {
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
    };

    let cursor: number = 0;
    let idx: number = 0;
    while (idx < events.length) {
      const eventT: number = events[idx]!.t;
      if (eventT > cursor) {
        appendInterval(cursor, eventT);
        cursor = eventT;
      }
      while (idx < events.length && events[idx]!.t <= eventT + spanEps) {
        const ev = events[idx]!;
        if (ev.kind === "region" && ev.region) {
          if (ev.delta === 1) activeRegions.add(ev.region);
          else activeRegions.delete(ev.region);
        } else if (ev.kind === "spill" && ev.spill) {
          if (ev.delta === 1) activeSpills.add(ev.spill);
          else activeSpills.delete(ev.spill);
        }
        ++idx;
      }
    }
    if (length > cursor) {
      appendInterval(cursor, length);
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
  const tolX: number = weldDistance(Math.max(Math.abs(b.min.x), Math.abs(b.max.x), b.max.x - b.min.x));
  const tolY: number = weldDistance(Math.max(Math.abs(b.min.y), Math.abs(b.max.y), b.max.y - b.min.y));
  const tolZ: number = weldDistance(Math.max(Math.abs(b.min.z), Math.abs(b.max.z), b.max.z - b.min.z));
  return (
    p.x >= b.min.x - tolX &&
    p.x <= b.max.x + tolX &&
    p.y >= b.min.y - tolY &&
    p.y <= b.max.y + tolY &&
    p.z >= b.min.z - tolZ &&
    p.z <= b.max.z + tolZ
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
  const tolX: number = weldDistance(Math.max(Math.abs(bounds.min.x), Math.abs(bounds.max.x), bounds.max.x - bounds.min.x));
  const tolY: number = weldDistance(Math.max(Math.abs(bounds.min.y), Math.abs(bounds.max.y), bounds.max.y - bounds.min.y));
  const tolZ: number = weldDistance(Math.max(Math.abs(bounds.min.z), Math.abs(bounds.max.z), bounds.max.z - bounds.min.z));

  if (dir.x === 0) {
    if (origin.x < bounds.min.x - tolX || origin.x > bounds.max.x + tolX) return null;
  } else {
    let t0: number = (bounds.min.x - origin.x) / dir.x;
    let t1: number = (bounds.max.x - origin.x) / dir.x;
    if (t0 > t1) {
      const tmp: number = t0;
      t0 = t1;
      t1 = tmp;
    }
    if (t0 > tMin) tMin = t0;
    if (t1 < tMax) tMax = t1;
    if (tMin > tMax) return null;
  }

  if (dir.y === 0) {
    if (origin.y < bounds.min.y - tolY || origin.y > bounds.max.y + tolY) return null;
  } else {
    let t0: number = (bounds.min.y - origin.y) / dir.y;
    let t1: number = (bounds.max.y - origin.y) / dir.y;
    if (t0 > t1) {
      const tmp: number = t0;
      t0 = t1;
      t1 = tmp;
    }
    if (t0 > tMin) tMin = t0;
    if (t1 < tMax) tMax = t1;
    if (tMin > tMax) return null;
  }

  if (dir.z === 0) {
    if (origin.z < bounds.min.z - tolZ || origin.z > bounds.max.z + tolZ) return null;
  } else {
    let t0: number = (bounds.min.z - origin.z) / dir.z;
    let t1: number = (bounds.max.z - origin.z) / dir.z;
    if (t0 > t1) {
      const tmp: number = t0;
      t0 = t1;
      t1 = tmp;
    }
    if (t0 > tMin) tMin = t0;
    if (t1 < tMax) tMax = t1;
    if (tMin > tMax) return null;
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

function collectRegionRaySpans(
  candidate: IPreparedAirRegion,
  worldOrigin: IAutoMovieVector3,
  worldDir: IAutoMovieVector3,
  slabStart: number,
  slabEnd: number,
  spanEps: number,
): readonly (readonly [number, number])[] {
  if (!(slabEnd - slabStart > spanEps)) return [];
  const origin = candidate.toLocal(worldOrigin);
  const dir = candidate.toLocalDir(worldDir);
  const { planOuter, planHoles, yRange } = candidate.record;
  const splits: number[] = [slabStart, slabEnd];

  if (planOuter && yRange) {
    let tLo: number = slabStart;
    let tHi: number = slabEnd;
    if (dir.y === 0) {
      const tolY: number = weldDistance(Math.max(Math.abs(yRange[0]), Math.abs(yRange[1])));
      if (origin.y < yRange[0] - tolY || origin.y > yRange[1] + tolY) return [];
    } else {
      let ty0: number = (yRange[0] - origin.y) / dir.y;
      let ty1: number = (yRange[1] - origin.y) / dir.y;
      if (ty0 > ty1) {
        const tmp: number = ty0;
        ty0 = ty1;
        ty1 = tmp;
      }
      if (ty0 > tLo) tLo = ty0;
      if (ty1 < tHi) tHi = ty1;
      if (!(tHi - tLo > spanEps)) return [];
    }
    splits.length = 0;
    splits.push(tLo, tHi);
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
        if (denom === 0) continue;
        const qx: number = a.x - origin.x;
        const qz: number = a.y - origin.z;
        const t: number = (qx * ez - qz * ex) / denom;
        const u: number = (qx * dir.z - qz * dir.x) / denom;
        if (t > tLo + spanEps && t < tHi - spanEps && u >= -1e-9 && u <= 1 + 1e-9) {
          splits.push(t);
        }
      }
    }
    splits.sort((a, b) => a - b);
    const spans: [number, number][] = [];
    for (let i: number = 0; i + 1 < splits.length; ++i) {
      const a: number = splits[i]!;
      const b: number = splits[i + 1]!;
      if (!(b - a > spanEps)) continue;
      const midT: number = (a + b) * 0.5;
      if (
        inPlanarRegion(
          { x: origin.x + dir.x * midT, y: origin.z + dir.z * midT },
          { outer: planOuter, holes: planHoles },
        )
      ) {
        const prev = spans[spans.length - 1];
        if (prev && a - prev[1] <= spanEps) prev[1] = b;
        else spans.push([a, b]);
      }
    }
    return spans;
  }

  // General face-plane intersection for swept/non-extruded regions.
  for (const face of candidate.record.faces) {
    if (face.outline.length < 3) continue;
    const n = face.normal;
    const denom: number = worldDir.x * n.x + worldDir.y * n.y + worldDir.z * n.z;
    if (denom === 0) continue;
    const p0 = face.outline[0]!;
    const num: number =
      (p0.x - worldOrigin.x) * n.x +
      (p0.y - worldOrigin.y) * n.y +
      (p0.z - worldOrigin.z) * n.z;
    const t: number = num / denom;
    if (t > slabStart + spanEps && t < slabEnd - spanEps) splits.push(t);
  }
  splits.sort((a, b) => a - b);
  const spans: [number, number][] = [];
  for (let i: number = 0; i + 1 < splits.length; ++i) {
    const a: number = splits[i]!;
    const b: number = splits[i + 1]!;
    if (!(b - a > spanEps)) continue;
    const midT: number = (a + b) * 0.5;
    const mid: IAutoMovieVector3 = {
      x: worldOrigin.x + worldDir.x * midT,
      y: worldOrigin.y + worldDir.y * midT,
      z: worldOrigin.z + worldDir.z * midT,
    };
    if (regionAtPoint([candidate.record], mid) !== null) {
      const prev = spans[spans.length - 1];
      if (prev && a - prev[1] <= spanEps) prev[1] = b;
      else spans.push([a, b]);
    }
  }
  return spans;
}

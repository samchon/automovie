import type {
  IAutoMovieEnvironmentSight,
  IAutoMovieRigidTransform,
  IAutoMovieSpaceLayer,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { builtSpaceContainsPoint } from "../built-space-volume/builtSpaceContainsPoint";
import { weldDistance } from "../mesh-topology/weldDistance";
import { inverse as rigidInverse, preparePoint } from "../rigid-transforms/rigidTransform";
import { inverse as quatInverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { sightCone } from "./sightCone";

/**
 * Evaluate demanded visibility relations between regions or anchors of a place
 * through its openings, answering each demand as `met`, `broken`, or `undecided`
 * with explicit share bounds and the primary occluder.
 *
 * Returns immediately with zero visibility work when `demands` is empty.
 * Moves neither boundaries nor cameras.
 *
 * @reference Luebke and Georges (1995), "Portals and Mirrors: Simple, Fast
 *   Evaluation of Potentially Visible Sets"
 */
export function environmentSight(
  props: environmentSight.IProps,
): readonly environmentSight.IAnswer[] {
  const {
    demands,
    layer,
    resolveRegion,
    obstacles = [],
    openingStates,
    activeState,
    gridSize = 16,
    onRayCast,
    onObstacleRead,
    onOpeningVisited,
  } = props;

  // Zero visibility work when no sight demand is declared.
  if (demands.length === 0) return [];

  const closedOpaque = new Set<string>();
  if (openingStates) {
    for (const [id, status] of openingStates) {
      if (status === "closed-opaque") closedOpaque.add(id);
    }
  }

  const leafSpaces = layer ? collectLeafSpaces(layer) : [];

  return demands.map((demand): environmentSight.IAnswer => {
    if (demand.states?.length && activeState && !matchesAnyState(demand.states, activeState)) {
      return {
        id: demand.id,
        verdict: "undecided",
        share: 0,
        bounds: { min: 0, max: 1 },
        proven: false,
        primaryBlocker: null,
        raysCast: 0,
        skipped: true,
      };
    }

    const fromRegion = resolveRegion(demand.from);
    const toRegion = resolveRegion(demand.to);
    if (!fromRegion || !toRegion) {
      return {
        id: demand.id,
        verdict: "undecided",
        share: 0,
        bounds: { min: 0, max: 1 },
        proven: false,
        primaryBlocker: null,
        raysCast: 0,
      };
    }

    const eye: IAutoMovieVector3 = fromRegion.center;
    const srcSpace: string | null = fromRegion.spaceId !== undefined
      ? fromRegion.spaceId
      : locateSpace(leafSpaces, eye);
    const dstSpace: string | null = toRegion.spaceId !== undefined
      ? toRegion.spaceId
      : locateSpace(leafSpaces, toRegion.center);

    let reachableCones: Map<string | null, readonly (sightCone.ICone | null)[]> | null = null;
    let targetCones: readonly (sightCone.ICone | null)[] | null = null;

    if (layer && srcSpace !== null) {
      reachableCones = sightCone.reachCones({
        environment: layer,
        camera: eye,
        starts: [srcSpace],
        view: null,
        closedOpenings: closedOpaque,
        onOpeningVisited,
      });

      if (dstSpace !== null) {
        const cones = reachableCones.get(dstSpace);
        if (!cones || cones.length === 0) {
          // Exact portal reach proof: closed opaque openings or geometry cut off the target room.
          const blocker: string | null = findClosedOpeningBlocker(layer, closedOpaque, dstSpace);
          return buildProvenZero(demand, blocker);
        }
        targetCones = cones;
        if (!boxIntersectsAnyCone(eye, toRegion.bounds, cones)) {
          // Exact portal clip proof: target lies completely outside every clipped portal cone.
          return buildProvenZero(demand, "portal-clip");
        }
      }
    }

    // Filter candidate opaque obstacles: skip transparent leaves and rooms behind closed doors.
    const queryBounds: IAutoMovieWorldBounds = expandBounds(toRegion.bounds, eye);
    const candidates: environmentSight.IObstacle[] = [];
    for (const obs of obstacles) {
      if (obs.transparent) continue;
      if (reachableCones && obs.spaceId !== undefined && obs.spaceId !== null && !reachableCones.has(obs.spaceId)) {
        continue;
      }
      onObstacleRead?.(obs.id);
      if (boundsOverlap(obs.bounds, queryBounds)) {
        candidates.push(obs);
      }
    }

    const cells: readonly ITargetCell[] = buildStratifiedTargetCells(
      toRegion,
      eye,
      gridSize,
    );
    const totalRays: number = cells.length;
    let visibleHits: number = 0;
    let provenClear: number = 0;
    let provenBlocked: number = 0;
    const blockerCounts = new Map<string, number>();

    // Precompute world corners for box obstacles once for fast pyramid-separation certification.
    const preparedCandidates: readonly IPreparedObstacle[] = candidates.map(prepareObstacle);

    for (const cell of cells) {
      onRayCast?.();
      const targetPt: IAutoMovieVector3 = cell.center;
      const dx: number = targetPt.x - eye.x;
      const dy: number = targetPt.y - eye.y;
      const dz: number = targetPt.z - eye.z;
      const dist: number = hypotBinary64(dx, dy, dz);
      if (dist <= weldDistance(1)) {
        ++visibleHits;
        ++provenClear;
        continue;
      }
      const dir: IAutoMovieVector3 = { x: dx / dist, y: dy / dist, z: dz / dist };

      // 1. Center ray visibility estimate and primary blocker accounting.
      if (targetCones && !targetCones.some((cone) => sightCone.containsDirection(cone, dir))) {
        blockerCounts.set("portal-clip", (blockerCounts.get("portal-clip") ?? 0) + 1);
      } else {
        const eps: number = weldDistance(1 + dist);
        let nearestT: number = dist - eps;
        let hitId: string | null = null;
        for (const prep of preparedCandidates) {
          const t: number | null = rayIntersectsObstacle(eye, dir, nearestT, prep.obstacle);
          if (t !== null && t >= eps && t < nearestT) {
            nearestT = t;
            hitId = prep.obstacle.id;
          }
        }
        if (hitId === null) {
          ++visibleHits;
        } else {
          blockerCounts.set(hitId, (blockerCounts.get(hitId) ?? 0) + 1);
        }
      }

      // 2. Exact algebraic cell certification (sound conservative bounds):
      // (a) Proven blocked if every surviving portal cone separates all 4 cell corners,
      //     OR if one single convex opaque obstacle intercepts all 4 corner rays before the cell.
      if (
        (targetCones !== null && !cornersIntersectAnyCone(eye, cell.corners, targetCones)) ||
        cellProvenBlockedBySingleObstacle(eye, cell.corners, preparedCandidates)
      ) {
        ++provenBlocked;
        continue;
      }

      // (b) Proven clear ONLY if ONE single surviving portal cone contains all 4 cell corners
      //     (same-cone containment) AND every candidate obstacle is proven disjoint from the
      //     cell's convex sight pyramid [eye, c00, c10, c11, c01].
      const sameConeContainsCell: boolean =
        targetCones === null ||
        targetCones.some((cone) => allPointsInCone(eye, cell.corners, cone));
      if (sameConeContainsCell && cellPyramidClearOfObstacles(eye, cell.corners, preparedCandidates)) {
        ++provenClear;
      }
    }

    let primaryBlocker: string | null = null;
    let maxBlocked: number = 0;
    for (const [id, count] of blockerCounts) {
      if (count > maxBlocked) {
        maxBlocked = count;
        primaryBlocker = id;
      }
    }

    const share: number = totalRays > 0 ? visibleHits / totalRays : 0;
    const bounds: { readonly min: number; readonly max: number } = totalRays > 0
      ? {
          min: provenClear / totalRays,
          max: (totalRays - provenBlocked) / totalRays,
        }
      : { min: 0, max: 0 };
    const proven: boolean = totalRays > 0 && provenClear + provenBlocked === totalRays;

    return {
      id: demand.id,
      verdict: judgeDemand(demand, bounds),
      share,
      bounds,
      proven,
      primaryBlocker,
      raysCast: totalRays,
    };
  });
}

export namespace environmentSight {
  /** Observer or target region resolved from an environment anchor or room path. */
  export interface IRegion {
    readonly spaceId?: string | null;
    readonly center: IAutoMovieVector3;
    readonly bounds: IAutoMovieWorldBounds;
    /** Optional explicit rectangular target face for stratified sampling. */
    readonly face?: {
      readonly origin: IAutoMovieVector3;
      readonly uAxis: IAutoMovieVector3;
      readonly vAxis: IAutoMovieVector3;
      readonly width: number;
      readonly height: number;
    };
  }

  /** Solid occluder tested along surviving sight rays. */
  export interface IObstacle {
    readonly id: string;
    readonly spaceId?: string | null;
    readonly bounds: IAutoMovieWorldBounds;
    readonly transparent?: boolean;
    readonly kind: "box" | "sphere";
    readonly frame: IAutoMovieRigidTransform;
    readonly halfExtents?: IAutoMovieVector3;
    readonly radius?: number;
  }

  /** Inputs to demanded sight evaluation. */
  export interface IProps {
    readonly demands: readonly IAutoMovieEnvironmentSight[];
    readonly layer?: IAutoMovieSpaceLayer;
    readonly resolveRegion: (path: readonly [string, ...string[]]) => IRegion | null;
    readonly obstacles?: readonly IObstacle[];
    /** Per-opening leaf status: closed opaque blocks portals; closed transparent passes sight. */
    readonly openingStates?: ReadonlyMap<string, "open" | "closed-opaque" | "closed-transparent">;
    /** Active environment choice state used to filter `demand.states`. */
    readonly activeState?: Readonly<Record<string, string>>;
    /** Stratified grid subdivisions per axis (`gridSize x gridSize` rays). Defaults to 16. */
    readonly gridSize?: number;
    readonly onRayCast?: () => void;
    readonly onObstacleRead?: (id: string) => void;
    readonly onOpeningVisited?: (openingId: string) => void;
  }

  /** Verdict for one demanded sight relation. */
  export type Verdict = "met" | "broken" | "undecided";

  /** Measured visibility share, bounds, verdict and primary blocker for one sight demand. */
  export interface IAnswer {
    readonly id: string;
    readonly verdict: Verdict;
    readonly share: number;
    readonly bounds: { readonly min: number; readonly max: number };
    /** True only when portal clipping or obstacle-free frustum algebraically proves the bound. */
    readonly proven: boolean;
    readonly primaryBlocker: string | null;
    readonly raysCast: number;
    readonly skipped?: boolean;
  }

  /** One time interval during which a camera path comes nearer to a backdrop than allowed. */
  export interface IBackdropBreach {
    readonly start: number;
    readonly end: number;
    readonly minimumDistance: number;
  }

  /**
   * Check a piecewise-linear camera path against a backdrop's `minimumViewingDistance`
   * by exact analytical segment-to-AABB quadratic distance evaluation, returning every
   * time interval where the path comes nearer than allowed and the exact closest distance.
   * Moves neither backdrop nor camera.
   */
  export function checkBackdropDistance(props: {
    readonly bounds: IAutoMovieWorldBounds;
    readonly minimumViewingDistance: number;
    readonly samples: readonly { readonly time: number; readonly position: IAutoMovieVector3 }[];
  }): {
    readonly ok: boolean;
    readonly minimumDistance: number;
    readonly minimumViewingDistance: number;
    readonly breaches: readonly IBackdropBreach[];
  } {
    const { bounds, minimumViewingDistance, samples } = props;
    if (samples.length === 0) {
      return { ok: true, minimumDistance: Infinity, minimumViewingDistance, breaches: [] };
    }
    if (samples.length === 1) {
      const d: number = pointToBoundsDistance(samples[0]!.position, bounds);
      const t: number = samples[0]!.time;
      return d < minimumViewingDistance
        ? {
            ok: false,
            minimumDistance: d,
            minimumViewingDistance,
            breaches: [{ start: t, end: t, minimumDistance: d }],
          }
        : { ok: true, minimumDistance: d, minimumViewingDistance, breaches: [] };
    }

    const rSq: number = minimumViewingDistance * minimumViewingDistance;
    let globalMin: number = Infinity;
    const rawBreaches: { start: number; end: number; minimumDistance: number }[] = [];

    for (let i: number = 0; i < samples.length - 1; ++i) {
      const s0 = samples[i]!;
      const s1 = samples[i + 1]!;
      const dt: number = s1.time - s0.time;
      const seg = analyzeSegmentToBounds(s0.position, s1.position, bounds, rSq);
      if (seg.minDistance < globalMin) globalMin = seg.minDistance;
      for (const span of seg.breaches) {
        rawBreaches.push({
          start: s0.time + span.u0 * dt,
          end: s0.time + span.u1 * dt,
          minimumDistance: span.minDistance,
        });
      }
    }

    // Merge touching or overlapping breach spans across adjacent segments/subintervals.
    const merged: IBackdropBreach[] = [];
    for (const b of rawBreaches) {
      const prev = merged.at(-1);
      const tol: number = weldDistance(1 + Math.abs(b.start) + Math.abs(b.end));
      if (prev && b.start <= prev.end + tol) {
        merged[merged.length - 1] = {
          start: prev.start,
          end: Math.max(prev.end, b.end),
          minimumDistance: Math.min(prev.minimumDistance, b.minimumDistance),
        };
      } else {
        merged.push(b);
      }
    }

    return {
      ok: merged.length === 0,
      minimumDistance: globalMin,
      minimumViewingDistance,
      breaches: merged,
    };
  }
}

function analyzeSegmentToBounds(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  bounds: IAutoMovieWorldBounds,
  rSq: number,
): {
  readonly minDistance: number;
  readonly breaches: readonly { readonly u0: number; readonly u1: number; readonly minDistance: number }[];
} {
  // Collect all axis plane crossing parameters u in (0, 1) where P_c(u) crosses min_c or max_c.
  const breaks: number[] = [0, 1];
  const axes: readonly [number, number, number, number][] = [
    [a.x, b.x - a.x, bounds.min.x, bounds.max.x],
    [a.y, b.y - a.y, bounds.min.y, bounds.max.y],
    [a.z, b.z - a.z, bounds.min.z, bounds.max.z],
  ];
  for (const [p0, dp, lo, hi] of axes) {
    if (Math.abs(dp) > 1e-15) {
      const uLo: number = (lo - p0) / dp;
      const uHi: number = (hi - p0) / dp;
      if (uLo > 0 && uLo < 1) breaks.push(uLo);
      if (uHi > 0 && uHi < 1) breaks.push(uHi);
    }
  }
  breaks.sort((x, y) => x - y);

  let minDistSq: number = Infinity;
  const breaches: { readonly u0: number; readonly u1: number; readonly minDistance: number }[] = [];

  for (let k: number = 0; k < breaks.length - 1; ++k) {
    const uA: number = breaks[k]!;
    const uB: number = breaks[k + 1]!;
    if (uB - uA <= 1e-15) continue;
    const uMid: number = (uA + uB) / 2;

    // On (uA, uB), each axis distance is strictly affine: dc(u) = c0 + c1 * u.
    // Sum of squares f(u) = q2 * u^2 + q1 * u + q0 with q2 >= 0.
    let q2: number = 0;
    let q1: number = 0;
    let q0: number = 0;
    for (const [p0, dp, lo, hi] of axes) {
      const midVal: number = p0 + uMid * dp;
      let c0: number = 0;
      let c1: number = 0;
      if (midVal < lo) {
        c0 = lo - p0;
        c1 = -dp;
      } else if (midVal > hi) {
        c0 = p0 - hi;
        c1 = dp;
      }
      q2 += c1 * c1;
      q1 += 2 * c0 * c1;
      q0 += c0 * c0;
    }

    const evalSq = (u: number): number => Math.max(0, q2 * u * u + q1 * u + q0);
    const uStar: number = q2 > 1e-18 ? Math.max(uA, Math.min(uB, -q1 / (2 * q2))) : uA;
    const subMinSq: number = Math.min(evalSq(uA), evalSq(uB), evalSq(uStar));
    if (subMinSq < minDistSq) minDistSq = subMinSq;

    // Solve q2 * u^2 + q1 * u + (q0 - rSq) < 0 on [uA, uB].
    if (subMinSq < rSq) {
      if (q2 <= 1e-18) {
        if (Math.abs(q1) <= 1e-18) {
          if (q0 < rSq) breaches.push({ u0: uA, u1: uB, minDistance: Math.sqrt(subMinSq) });
        } else {
          const root: number = (rSq - q0) / q1;
          const b0: number = q1 > 0 ? uA : Math.max(uA, root);
          const b1: number = q1 > 0 ? Math.min(uB, root) : uB;
          if (b1 > b0) breaches.push({ u0: b0, u1: b1, minDistance: Math.sqrt(subMinSq) });
        }
      } else {
        const disc: number = Math.max(0, q1 * q1 - 4 * q2 * (q0 - rSq));
        const sqrtDisc: number = Math.sqrt(disc);
        const r0: number = (-q1 - sqrtDisc) / (2 * q2);
        const r1: number = (-q1 + sqrtDisc) / (2 * q2);
        const b0: number = Math.max(uA, r0);
        const b1: number = Math.min(uB, r1);
        if (b1 > b0) breaches.push({ u0: b0, u1: b1, minDistance: Math.sqrt(subMinSq) });
      }
    }
  }

  return { minDistance: Math.sqrt(Math.max(0, minDistSq)), breaches };
}

function buildProvenZero(
  demand: IAutoMovieEnvironmentSight,
  blocker: string | null,
): environmentSight.IAnswer {
  const bounds = { min: 0, max: 0 } as const;
  return {
    id: demand.id,
    verdict: judgeDemand(demand, bounds),
    share: 0,
    bounds,
    proven: true,
    primaryBlocker: blocker,
    raysCast: 0,
  };
}

function judgeDemand(
  demand: IAutoMovieEnvironmentSight,
  bounds: { readonly min: number; readonly max: number },
): environmentSight.Verdict {
  if (demand.bound === "at-least") {
    if (bounds.min >= demand.share) return "met";
    if (bounds.max < demand.share) return "broken";
    return "undecided";
  }
  if (bounds.max <= demand.share) return "met";
  if (bounds.min > demand.share) return "broken";
  return "undecided";
}

function matchesAnyState(
  states: readonly Readonly<Record<string, string>>[],
  active: Readonly<Record<string, string>>,
): boolean {
  return states.some((candidate) =>
    Object.entries(candidate).every(([axis, val]) => active[axis] === val),
  );
}

function collectLeafSpaces(layer: IAutoMovieSpaceLayer) {
  const parents = new Set<string>();
  for (const s of layer.spaces) if (s.parent !== null) parents.add(s.parent);
  return layer.spaces.filter((s) => !parents.has(s.id));
}

function locateSpace(
  leaves: readonly IAutoMovieSpaceLayer["spaces"][number][],
  point: IAutoMovieVector3,
): string | null {
  for (const leaf of leaves) {
    if (leaf.cells.length > 0 && builtSpaceContainsPoint(leaf, point)) return leaf.id;
  }
  return null;
}

function findClosedOpeningBlocker(
  layer: IAutoMovieSpaceLayer,
  closedOpaque: ReadonlySet<string>,
  dstSpace: string,
): string | null {
  if (closedOpaque.size === 0) return "wall";
  const boundaryById = new Map(layer.boundaries.map((b) => [b.id, b]));
  for (const id of closedOpaque) {
    const portal = layer.openings.find((o) => o.id === id);
    const boundary = portal ? boundaryById.get(portal.boundary) : undefined;
    if (boundary && boundary.spaces.includes(dstSpace)) {
      return id;
    }
  }
  return closedOpaque.values().next().value ?? "wall";
}

function boxCorners(bounds: IAutoMovieWorldBounds): IAutoMovieVector3[] {
  const xs = [bounds.min.x, bounds.max.x];
  const ys = [bounds.min.y, bounds.max.y];
  const zs = [bounds.min.z, bounds.max.z];
  const out: IAutoMovieVector3[] = [];
  for (const x of xs) for (const y of ys) for (const z of zs) out.push({ x, y, z });
  return out;
}

function boxIntersectsAnyCone(
  eye: IAutoMovieVector3,
  bounds: IAutoMovieWorldBounds,
  cones: readonly (sightCone.ICone | null)[],
): boolean {
  const corners = boxCorners(bounds);
  for (const cone of cones) {
    if (cone === null) return true;
    if (cone.rays.length === 0) continue;
    // If no single plane of the cone separates all 8 box corners from the cone, the box may intersect it.
    const separated: boolean = cone.planes.some((plane) =>
      corners.every((c) => {
        const dx: number = c.x - eye.x;
        const dy: number = c.y - eye.y;
        const dz: number = c.z - eye.z;
        const len: number = hypotBinary64(dx, dy, dz);
        return dx * plane.x + dy * plane.y + dz * plane.z < -sightCone.SLACK * len;
      }),
    );
    if (!separated) return true;
  }
  return false;
}

interface ITargetCell {
  readonly center: IAutoMovieVector3;
  readonly corners: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
}

interface IPreparedObstacle {
  readonly obstacle: environmentSight.IObstacle;
  readonly worldCorners: readonly IAutoMovieVector3[];
}

function prepareObstacle(obstacle: environmentSight.IObstacle): IPreparedObstacle {
  if (obstacle.kind === "sphere" || !obstacle.halfExtents) {
    return { obstacle, worldCorners: [] };
  }
  const map = preparePoint(obstacle.frame);
  const { x: hx, y: hy, z: hz } = obstacle.halfExtents;
  const worldCorners: IAutoMovieVector3[] = [];
  for (const sx of [-hx, hx]) {
    for (const sy of [-hy, hy]) {
      for (const sz of [-hz, hz]) {
        worldCorners.push(map({ x: sx, y: sy, z: sz }));
      }
    }
  }
  return { obstacle, worldCorners };
}

function cornersIntersectAnyCone(
  eye: IAutoMovieVector3,
  corners: readonly IAutoMovieVector3[],
  cones: readonly (sightCone.ICone | null)[],
): boolean {
  for (const cone of cones) {
    if (cone === null) return true;
    if (cone.rays.length === 0) continue;
    const separated: boolean = cone.planes.some((plane) =>
      corners.every((c) => {
        const dx: number = c.x - eye.x;
        const dy: number = c.y - eye.y;
        const dz: number = c.z - eye.z;
        const len: number = hypotBinary64(dx, dy, dz);
        return dx * plane.x + dy * plane.y + dz * plane.z < -sightCone.SLACK * len;
      }),
    );
    if (!separated) return true;
  }
  return false;
}

function allPointsInCone(
  eye: IAutoMovieVector3,
  points: readonly IAutoMovieVector3[],
  cone: sightCone.ICone | null,
): boolean {
  if (cone === null) return true;
  if (cone.rays.length === 0) return false;
  return points.every((c) => {
    const dx: number = c.x - eye.x;
    const dy: number = c.y - eye.y;
    const dz: number = c.z - eye.z;
    const len: number = hypotBinary64(dx, dy, dz);
    if (len <= weldDistance(1)) return true;
    return sightCone.containsDirection(cone, { x: dx / len, y: dy / len, z: dz / len });
  });
}

/**
 * By convexity of a single box/sphere obstacle and of the sight pyramid, if all 4 corner
 * rays from `eye` to the cell corners hit the SAME obstacle strictly in front of the cell,
 * every interior ray of the cell is also blocked by that obstacle.
 */
function cellProvenBlockedBySingleObstacle(
  eye: IAutoMovieVector3,
  corners: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
  candidates: readonly IPreparedObstacle[],
): boolean {
  if (candidates.length === 0) return false;
  const rays: { readonly dir: IAutoMovieVector3; readonly dist: number; readonly eps: number }[] = [];
  for (const c of corners) {
    const dx: number = c.x - eye.x;
    const dy: number = c.y - eye.y;
    const dz: number = c.z - eye.z;
    const dist: number = hypotBinary64(dx, dy, dz);
    if (dist <= weldDistance(1)) return false;
    rays.push({
      dir: { x: dx / dist, y: dy / dist, z: dz / dist },
      dist,
      eps: weldDistance(1 + dist),
    });
  }
  for (const { obstacle } of candidates) {
    let coversAll: boolean = true;
    for (const r of rays) {
      const t: number | null = rayIntersectsObstacle(eye, r.dir, r.dist - r.eps, obstacle);
      if (t === null || t < r.eps) {
        coversAll = false;
        break;
      }
    }
    if (coversAll) return true;
  }
  return false;
}

/**
 * Certify that NO candidate obstacle intersects the convex sight pyramid
 * `conv(eye, c00, c10, c11, c01)` via exact separating half-space tests.
 */
function cellPyramidClearOfObstacles(
  eye: IAutoMovieVector3,
  corners: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
  candidates: readonly IPreparedObstacle[],
): boolean {
  if (candidates.length === 0) return true;
  const pyrBounds: IAutoMovieWorldBounds = pointsBounds([eye, ...corners]);
  const center: IAutoMovieVector3 = {
    x: (corners[0].x + corners[1].x + corners[2].x + corners[3].x) / 4,
    y: (corners[0].y + corners[1].y + corners[2].y + corners[3].y) / 4,
    z: (corners[0].z + corners[1].z + corners[2].z + corners[3].z) / 4,
  };
  // Build inward-pointing half-space planes of the 5-face sight pyramid: dot(p - origin, n) >= 0 inside.
  const planes: { readonly origin: IAutoMovieVector3; readonly normal: IAutoMovieVector3 }[] = [];
  for (let i: number = 0; i < 4; ++i) {
    const a = corners[i]!;
    const b = corners[(i + 1) % 4]!;
    const eaX: number = a.x - eye.x;
    const eaY: number = a.y - eye.y;
    const eaZ: number = a.z - eye.z;
    const ebX: number = b.x - eye.x;
    const ebY: number = b.y - eye.y;
    const ebZ: number = b.z - eye.z;
    let nx: number = eaY * ebZ - eaZ * ebY;
    let ny: number = eaZ * ebX - eaX * ebZ;
    let nz: number = eaX * ebY - eaY * ebX;
    const len: number = hypotBinary64(nx, ny, nz);
    if (len <= 1e-12) continue;
    nx /= len;
    ny /= len;
    nz /= len;
    // Orient normal inward toward the cell center.
    if ((center.x - eye.x) * nx + (center.y - eye.y) * ny + (center.z - eye.z) * nz < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    planes.push({ origin: eye, normal: { x: nx, y: ny, z: nz } });
  }
  // Far cap plane through cell corners oriented toward eye.
  const uX: number = corners[1].x - corners[0].x;
  const uY: number = corners[1].y - corners[0].y;
  const uZ: number = corners[1].z - corners[0].z;
  const vX: number = corners[3].x - corners[0].x;
  const vY: number = corners[3].y - corners[0].y;
  const vZ: number = corners[3].z - corners[0].z;
  let fnX: number = uY * vZ - uZ * vY;
  let fnY: number = uZ * vX - uX * vZ;
  let fnZ: number = uX * vY - uY * vX;
  const fnLen: number = hypotBinary64(fnX, fnY, fnZ);
  if (fnLen > 1e-12) {
    fnX /= fnLen;
    fnY /= fnLen;
    fnZ /= fnLen;
    if ((eye.x - center.x) * fnX + (eye.y - center.y) * fnY + (eye.z - center.z) * fnZ < 0) {
      fnX = -fnX;
      fnY = -fnY;
      fnZ = -fnZ;
    }
    planes.push({ origin: center, normal: { x: fnX, y: fnY, z: fnZ } });
  }

  const pyrPts: readonly IAutoMovieVector3[] = [eye, ...corners];
  for (const prep of candidates) {
    const obs = prep.obstacle;
    if (!boundsOverlap(obs.bounds, pyrBounds)) continue;
    let separated: boolean = false;
    if (obs.kind === "sphere") {
      const r: number = obs.radius ?? 0;
      const c: IAutoMovieVector3 = obs.frame.position;
      separated = planes.some(({ origin, normal }) => {
        const signed: number = (c.x - origin.x) * normal.x + (c.y - origin.y) * normal.y + (c.z - origin.z) * normal.z;
        return signed + r < -weldDistance(1 + r);
      });
    } else if (prep.worldCorners.length === 8) {
      // Check pyramid planes separating all 8 obstacle corners.
      separated = planes.some(({ origin, normal }) =>
        prep.worldCorners.every((pt) => {
          const signed: number =
            (pt.x - origin.x) * normal.x +
            (pt.y - origin.y) * normal.y +
            (pt.z - origin.z) * normal.z;
          return signed < -weldDistance(1 + Math.abs(signed));
        }),
      );
      // Also check obstacle's 3 local box slabs separating all 5 pyramid vertices.
      if (!separated && obs.halfExtents) {
        const inv = rigidInverse(obs.frame);
        const toLocal = preparePoint(inv);
        const localPyr = pyrPts.map(toLocal);
        const { x: hx, y: hy, z: hz } = obs.halfExtents;
        const eps: number = weldDistance(1 + hx + hy + hz);
        separated =
          localPyr.every((p) => p.x < -hx - eps) ||
          localPyr.every((p) => p.x > hx + eps) ||
          localPyr.every((p) => p.y < -hy - eps) ||
          localPyr.every((p) => p.y > hy + eps) ||
          localPyr.every((p) => p.z < -hz - eps) ||
          localPyr.every((p) => p.z > hz + eps);
      }
    }
    if (!separated) return false;
  }
  return true;
}

function pointsBounds(points: readonly IAutoMovieVector3[]): IAutoMovieWorldBounds {
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const p of points) {
    if (p.x < min.x) min.x = p.x;
    if (p.y < min.y) min.y = p.y;
    if (p.z < min.z) min.z = p.z;
    if (p.x > max.x) max.x = p.x;
    if (p.y > max.y) max.y = p.y;
    if (p.z > max.z) max.z = p.z;
  }
  return { min, max };
}

function buildStratifiedTargetCells(
  region: environmentSight.IRegion,
  eye: IAutoMovieVector3,
  gridSize: number,
): readonly ITargetCell[] {
  const g: number = Math.max(1, Math.floor(gridSize));
  const cells: ITargetCell[] = [];

  if (region.face) {
    const { origin, uAxis, vAxis, width, height } = region.face;
    const at = (uFrac: number, vFrac: number): IAutoMovieVector3 => {
      const u: number = (uFrac - 0.5) * width;
      const v: number = (vFrac - 0.5) * height;
      return {
        x: origin.x + u * uAxis.x + v * vAxis.x,
        y: origin.y + u * uAxis.y + v * vAxis.y,
        z: origin.z + u * uAxis.z + v * vAxis.z,
      };
    };
    for (let i: number = 0; i < g; ++i) {
      for (let j: number = 0; j < g; ++j) {
        cells.push({
          center: at((i + 0.5) / g, (j + 0.5) / g),
          corners: [
            at(i / g, j / g),
            at((i + 1) / g, j / g),
            at((i + 1) / g, (j + 1) / g),
            at(i / g, (j + 1) / g),
          ],
        });
      }
    }
    return cells;
  }

  const { min, max } = region.bounds;
  const cx: number = (min.x + max.x) / 2;
  const cy: number = (min.y + max.y) / 2;
  const cz: number = (min.z + max.z) / 2;
  const dx: number = eye.x - cx;
  const dy: number = eye.y - cy;
  const dz: number = eye.z - cz;
  const ax: number = Math.abs(dx);
  const ay: number = Math.abs(dy);
  const az: number = Math.abs(dz);

  const at = (fu: number, fv: number): IAutoMovieVector3 => {
    if (az >= ax && az >= ay) {
      return {
        x: min.x + fu * (max.x - min.x),
        y: min.y + fv * (max.y - min.y),
        z: dz >= 0 ? max.z : min.z,
      };
    }
    if (ax >= ay && ax >= az) {
      return {
        x: dx >= 0 ? max.x : min.x,
        y: min.y + fv * (max.y - min.y),
        z: min.z + fu * (max.z - min.z),
      };
    }
    return {
      x: min.x + fu * (max.x - min.x),
      y: dy >= 0 ? max.y : min.y,
      z: min.z + fv * (max.z - min.z),
    };
  };

  for (let i: number = 0; i < g; ++i) {
    for (let j: number = 0; j < g; ++j) {
      cells.push({
        center: at((i + 0.5) / g, (j + 0.5) / g),
        corners: [
          at(i / g, j / g),
          at((i + 1) / g, j / g),
          at((i + 1) / g, (j + 1) / g),
          at(i / g, (j + 1) / g),
        ],
      });
    }
  }
  return cells;
}

function rayIntersectsObstacle(
  origin: IAutoMovieVector3,
  dir: IAutoMovieVector3,
  maxT: number,
  obstacle: environmentSight.IObstacle,
): number | null {
  const invFrame = rigidInverse(obstacle.frame);
  const localOrigin: IAutoMovieVector3 = preparePoint(invFrame)(origin);
  const localDir: IAutoMovieVector3 = rotateVector(quatInverse(obstacle.frame.rotation), dir);

  if (obstacle.kind === "sphere") {
    const r: number = obstacle.radius ?? 0;
    const b: number = localOrigin.x * localDir.x + localOrigin.y * localDir.y + localOrigin.z * localDir.z;
    const c: number = localOrigin.x * localOrigin.x + localOrigin.y * localOrigin.y + localOrigin.z * localOrigin.z - r * r;
    const disc: number = b * b - c;
    if (disc < 0) return null;
    const root: number = Math.sqrt(disc);
    const t0: number = -b - root;
    const t1: number = -b + root;
    const t: number = t0 >= 0 ? t0 : t1;
    return t >= 0 && t <= maxT ? t : null;
  }

  const h = obstacle.halfExtents;
  if (!h) return null;
  let tMin: number = 0;
  let tMax: number = maxT;
  const axes: readonly [number, number, number][] = [
    [localOrigin.x, localDir.x, h.x],
    [localOrigin.y, localDir.y, h.y],
    [localOrigin.z, localDir.z, h.z],
  ];
  for (const [o, d, extent] of axes) {
    if (Math.abs(d) <= 1e-15) {
      if (o < -extent || o > extent) return null;
    } else {
      let t1: number = (-extent - o) / d;
      let t2: number = (extent - o) / d;
      if (t1 > t2) {
        const tmp: number = t1;
        t1 = t2;
        t2 = tmp;
      }
      if (t1 > tMin) tMin = t1;
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax) return null;
    }
  }
  return tMin <= maxT ? tMin : null;
}

function expandBounds(
  bounds: IAutoMovieWorldBounds,
  pt: IAutoMovieVector3,
): IAutoMovieWorldBounds {
  return {
    min: {
      x: Math.min(bounds.min.x, pt.x),
      y: Math.min(bounds.min.y, pt.y),
      z: Math.min(bounds.min.z, pt.z),
    },
    max: {
      x: Math.max(bounds.max.x, pt.x),
      y: Math.max(bounds.max.y, pt.y),
      z: Math.max(bounds.max.z, pt.z),
    },
  };
}

function boundsOverlap(a: IAutoMovieWorldBounds, b: IAutoMovieWorldBounds): boolean {
  return (
    a.min.x <= b.max.x &&
    a.max.x >= b.min.x &&
    a.min.y <= b.max.y &&
    a.max.y >= b.min.y &&
    a.min.z <= b.max.z &&
    a.max.z >= b.min.z
  );
}

function pointToBoundsDistance(
  p: IAutoMovieVector3,
  b: IAutoMovieWorldBounds,
): number {
  const dx: number = p.x < b.min.x ? b.min.x - p.x : p.x > b.max.x ? p.x - b.max.x : 0;
  const dy: number = p.y < b.min.y ? b.min.y - p.y : p.y > b.max.y ? p.y - b.max.y : 0;
  const dz: number = p.z < b.min.z ? b.min.z - p.z : p.z > b.max.z ? p.z - b.max.z : 0;
  return hypotBinary64(dx, dy, dz);
}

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

    const samplePoints: readonly IAutoMovieVector3[] = buildStratifiedTargetPoints(
      toRegion,
      eye,
      gridSize,
    );
    const totalRays: number = samplePoints.length;
    let visibleHits: number = 0;
    const blockerCounts = new Map<string, number>();

    for (const targetPt of samplePoints) {
      onRayCast?.();
      const dx: number = targetPt.x - eye.x;
      const dy: number = targetPt.y - eye.y;
      const dz: number = targetPt.z - eye.z;
      const dist: number = hypotBinary64(dx, dy, dz);
      if (dist <= weldDistance(1)) {
        ++visibleHits;
        continue;
      }
      const dir: IAutoMovieVector3 = { x: dx / dist, y: dy / dist, z: dz / dist };

      if (targetCones && !targetCones.some((cone) => sightCone.containsDirection(cone, dir))) {
        blockerCounts.set("portal-clip", (blockerCounts.get("portal-clip") ?? 0) + 1);
        continue;
      }

      const eps: number = weldDistance(1 + dist);
      let nearestT: number = dist - eps;
      let hitId: string | null = null;
      for (const obs of candidates) {
        const t: number | null = rayIntersectsObstacle(eye, dir, nearestT, obs);
        if (t !== null && t >= eps && t < nearestT) {
          nearestT = t;
          hitId = obs.id;
        }
      }
      if (hitId === null) {
        ++visibleHits;
      } else {
        blockerCounts.set(hitId, (blockerCounts.get(hitId) ?? 0) + 1);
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
    const margin: number = 1 / Math.max(1, gridSize);
    const allCornersInCone: boolean =
      targetCones === null || allBoxCornersInAnyCone(eye, toRegion.bounds, targetCones);
    const exactClear: boolean =
      visibleHits === totalRays && candidates.length === 0 && allCornersInCone;

    // Sampled rays alone cannot prove 0 visibility (a thin slit can lie between rays),
    // so non-proven bounds always retain +/- (1 / gridSize) discretization margin.
    const bounds: { readonly min: number; readonly max: number } = exactClear
      ? { min: 1, max: 1 }
      : {
          min: Math.max(0, share - margin),
          max: Math.min(1, share + margin),
        };

    return {
      id: demand.id,
      verdict: judgeDemand(demand, bounds),
      share,
      bounds,
      proven: exactClear,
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
   * Check a sampled camera path against a backdrop's `minimumViewingDistance`, returning
   * every interval where the camera comes nearer than allowed and the closest distance.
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
    const distances: number[] = samples.map((s) => pointToBoundsDistance(s.position, bounds));
    let globalMin: number = Infinity;
    for (const d of distances) if (d < globalMin) globalMin = d;

    const breaches: IBackdropBreach[] = [];
    let openStart: number | null = null;
    let openMin: number = Infinity;

    for (let i: number = 0; i < samples.length; ++i) {
      const d: number = distances[i]!;
      const t: number = samples[i]!.time;
      const below: boolean = d < minimumViewingDistance;

      if (below) {
        if (openStart === null) {
          if (i > 0) {
            const prevD: number = distances[i - 1]!;
            const prevT: number = samples[i - 1]!.time;
            const alpha: number = (prevD - minimumViewingDistance) / (prevD - d);
            openStart = prevT + Math.max(0, Math.min(1, alpha)) * (t - prevT);
          } else {
            openStart = t;
          }
          openMin = d;
        } else if (d < openMin) {
          openMin = d;
        }
      } else if (openStart !== null) {
        const prevD: number = distances[i - 1]!;
        const prevT: number = samples[i - 1]!.time;
        const alpha: number = (minimumViewingDistance - prevD) / (d - prevD);
        const end: number = prevT + Math.max(0, Math.min(1, alpha)) * (t - prevT);
        breaches.push({ start: openStart, end, minimumDistance: openMin });
        openStart = null;
        openMin = Infinity;
      }
    }
    if (openStart !== null) {
      breaches.push({
        start: openStart,
        end: samples.at(-1)!.time,
        minimumDistance: openMin,
      });
    }

    return {
      ok: breaches.length === 0,
      minimumDistance: globalMin,
      minimumViewingDistance,
      breaches,
    };
  }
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

function allBoxCornersInAnyCone(
  eye: IAutoMovieVector3,
  bounds: IAutoMovieWorldBounds,
  cones: readonly (sightCone.ICone | null)[],
): boolean {
  const corners = boxCorners(bounds);
  return corners.every((c) => {
    const dx: number = c.x - eye.x;
    const dy: number = c.y - eye.y;
    const dz: number = c.z - eye.z;
    const len: number = hypotBinary64(dx, dy, dz);
    if (len <= weldDistance(1)) return true;
    const dir: IAutoMovieVector3 = { x: dx / len, y: dy / len, z: dz / len };
    return cones.some((cone) => sightCone.containsDirection(cone, dir));
  });
}

function buildStratifiedTargetPoints(
  region: environmentSight.IRegion,
  eye: IAutoMovieVector3,
  gridSize: number,
): readonly IAutoMovieVector3[] {
  const g: number = Math.max(1, Math.floor(gridSize));
  const points: IAutoMovieVector3[] = [];

  if (region.face) {
    const { origin, uAxis, vAxis, width, height } = region.face;
    for (let i: number = 0; i < g; ++i) {
      const u: number = ((i + 0.5) / g - 0.5) * width;
      for (let j: number = 0; j < g; ++j) {
        const v: number = ((j + 0.5) / g - 0.5) * height;
        points.push({
          x: origin.x + u * uAxis.x + v * vAxis.x,
          y: origin.y + u * uAxis.y + v * vAxis.y,
          z: origin.z + u * uAxis.z + v * vAxis.z,
        });
      }
    }
    return points;
  }

  // Pick the bounding-box face most directly facing the observer.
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

  for (let i: number = 0; i < g; ++i) {
    const fu: number = (i + 0.5) / g;
    for (let j: number = 0; j < g; ++j) {
      const fv: number = (j + 0.5) / g;
      if (az >= ax && az >= ay) {
        points.push({
          x: min.x + fu * (max.x - min.x),
          y: min.y + fv * (max.y - min.y),
          z: dz >= 0 ? max.z : min.z,
        });
      } else if (ax >= ay && ax >= az) {
        points.push({
          x: dx >= 0 ? max.x : min.x,
          y: min.y + fv * (max.y - min.y),
          z: min.z + fu * (max.z - min.z),
        });
      } else {
        points.push({
          x: min.x + fu * (max.x - min.x),
          y: dy >= 0 ? max.y : min.y,
          z: min.z + fv * (max.z - min.z),
        });
      }
    }
  }
  return points;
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

import type {
  IAutoMovieEnvironmentSight,
  IAutoMovieRigidTransform,
  IAutoMovieSpaceLayer,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { highWord } from "../binary64/binary64Operations/highWord";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { scaleByPowerOfTwo } from "../binary64/scaleByPowerOfTwo";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { builtSpaceContainsPoint } from "../built-space-volume/builtSpaceContainsPoint";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { weldDistance } from "../mesh-topology/weldDistance";
import { inverse, preparePoint } from "../rigid-transforms/rigidTransform";
import * as inverseModule from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { collisionIndex } from "./collisionIndex";
import { judgeDemand } from "./judgeDemand";
import { matchesAnyState } from "./matchesAnyState";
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
  possibleAreaBlockers: readonly IAutoMovieWorldBounds[] = [],
  // Share transforms only among demands from the same immutable layout.
  preparedObstacleCache = new Map<environmentSight.IObstacle, IPreparedObstacle>(),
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

  let nearby: ((bounds: IAutoMovieWorldBounds) => readonly environmentSight.IObstacle[]) | undefined;
  const closedOpaque = new Set<string>();
  if (openingStates) {
    for (const [id, status] of openingStates) {
      if (status === "closed-opaque") closedOpaque.add(id);
    }
  }

  const leafSpaces = layer ? collectLeafSpaces(layer) : [];
  const boundaryById = layer
    ? new Map(layer.boundaries.map((b) => [b.id, b]))
    : null;
  const openingById = layer
    ? new Map(layer.openings.map((o) => [o.id, o]))
    : null;
  const reachConesCache = new Map<
    string,
    Map<string | null, readonly (sightCone.ICone | null)[]>
  >();
  const getPreparedObstacle = (obs: environmentSight.IObstacle): IPreparedObstacle => {
    let prep = preparedObstacleCache.get(obs);
    if (!prep) {
      prep = prepareObstacle(obs);
      preparedObstacleCache.set(obs, prep);
    }
    return prep;
  };

  return demands.map((demand): environmentSight.IAnswer => {
    if (demand.states?.length && !matchesAnyState(demand.states, activeState ?? {})) {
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
      const coneKey: string = `${srcSpace}\0${eye.x}\0${eye.y}\0${eye.z}`;
      let cachedCones = reachConesCache.get(coneKey);
      if (!cachedCones) {
        cachedCones = sightCone.reachCones({
          environment: layer,
          camera: eye,
          starts: [srcSpace],
          view: null,
          closedOpenings: closedOpaque,
          onOpeningVisited,
        });
        reachConesCache.set(coneKey, cachedCones);
      }
      reachableCones = cachedCones;

      if (dstSpace !== null) {
        const cones = reachableCones.get(dstSpace);
        if (!cones || cones.length === 0) {
          // Exact portal reach proof: closed opaque openings or geometry cut off the target room.
          const blocker: string | null = findClosedOpeningBlocker(
            boundaryById!,
            openingById!,
            closedOpaque,
            dstSpace,
          );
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
    const demandCandidates: IDemandObstacle[] = [];
    if (!nearby && demands.length > 1 && obstacles.length) nearby = collisionIndex(obstacles);
    for (const obs of nearby ? nearby(queryBounds) : obstacles) {
      if (obs.transparent) continue;
      if (reachableCones && obs.spaceId !== undefined && obs.spaceId !== null && !reachableCones.has(obs.spaceId)) {
        continue;
      }
      const bounds = obs.bounds;
      if (nearby || boundsOverlap(bounds, queryBounds)) {
        onObstacleRead?.(obs.id);
        const prep: IPreparedObstacle = getPreparedObstacle(obs);
        const localEye: IAutoMovieVector3 = obs.kind === "sphere"
          ? {
              x: eye.x - obs.frame.position.x,
              y: eye.y - obs.frame.position.y,
              z: eye.z - obs.frame.position.z,
            }
          : prep.toLocal(eye);
        demandCandidates.push({
          index: demandCandidates.length,
          prep,
          localEye,
          bounds,
          weld: placeWeldDistance([queryBounds.min, queryBounds.max, bounds.min, bounds.max]),
        });
      }
    }

    const { min, max } = toRegion.bounds;
    if (!toRegion.face && min.x === max.x && min.y === max.y && min.z === max.z) {
      // A point anchor has one ray and no area cells.
      onRayCast?.();
      const x = min.x - eye.x, y = min.y - eye.y, z = min.z - eye.z;
      const length = hypotBinary64(x, y, z);
      const eps = weldDistance(1 + length);
      let blocker: string | null = null;
      if (length > eps) {
        const direction = { x: x / length, y: y / length, z: z / length };
        if (targetCones && !targetCones.some((cone) => sightCone.containsDirection(cone, direction))) {
          blocker = "portal-clip";
        } else {
          let distance = length - eps;
          for (const item of demandCandidates) {
            const t = sightBlockedAt(item, direction, eps, distance);
            if (t !== null && t < distance) {
              distance = t;
              blocker = item.prep.obstacle.id;
            }
          }
        }
      }
      const share = blocker === null ? 1 : 0;
      const bounds = { min: share, max: share };
      return { id: demand.id, verdict: judgeDemand(demand, bounds), share, bounds,
        proven: true, primaryBlocker: blocker, raysCast: 1 };
    }

    const candidateIndex = demandCandidates.length > 4
      ? collisionIndex(demandCandidates)
      : null;

    const g: number = Math.max(1, Math.floor(gridSize));
    const sampleGridPoint = makeTargetGridSampler(toRegion, eye);
    const totalRays: number = g * g;
    const hasBlockers: boolean = demandCandidates.length > 0 || possibleAreaBlockers.length > 0;

    // Whole-quad frustum early certification: if one surviving portal cone contains all 4
    // quad corners and the entire sight pyramid [eye, q00, q10, q11, q01] is algebraically
    // clear of every candidate obstacle, every interior cell is proven clear in O(1).
    if (possibleAreaBlockers.length === 0) {
      const q00: IAutoMovieVector3 = sampleGridPoint(0, 0);
      const q10: IAutoMovieVector3 = sampleGridPoint(1, 0);
      const q11: IAutoMovieVector3 = sampleGridPoint(1, 1);
      const q01: IAutoMovieVector3 = sampleGridPoint(0, 1);
      const quadCorners: readonly [
        IAutoMovieVector3,
        IAutoMovieVector3,
        IAutoMovieVector3,
        IAutoMovieVector3,
      ] = [q00, q10, q11, q01];
      const makeCornerVertex = (pt: IAutoMovieVector3): IGridVertex => {
        const dx: number = pt.x - eye.x;
        const dy: number = pt.y - eye.y;
        const dz: number = pt.z - eye.z;
        const dist: number = hypotBinary64(dx, dy, dz);
        return {
          point: pt,
          dist,
          eps: weldDistance(1 + dist),
          dir: dist > 0 ? { x: dx / dist, y: dy / dist, z: dz / dist } : ZERO_VEC,
          blockedBy: undefined,
        };
      };
      const wholeQuadInCone: boolean =
        targetCones === null ||
        (() => {
          const verts = [
            makeCornerVertex(q00),
            makeCornerVertex(q10),
            makeCornerVertex(q11),
            makeCornerVertex(q01),
          ];
          return targetCones.some((cone) => allVerticesInCone(verts, cone));
        })();
      if (
        wholeQuadInCone &&
        (!hasBlockers || cellPyramidClearOfObstacles(eye, quadCorners, demandCandidates, candidateIndex, possibleAreaBlockers))
      ) {
        if (onRayCast) {
          for (let k: number = 0; k < totalRays; ++k) onRayCast();
        }
        const bounds = { min: 1, max: 1 } as const;
        return {
          id: demand.id,
          verdict: judgeDemand(demand, bounds),
          share: 1,
          bounds,
          proven: true,
          primaryBlocker: null,
          raysCast: totalRays,
        };
      }
    }

    let visibleHits: number = 0;
    let provenClear: number = 0;
    let provenBlocked: number = 0;
    const blockerCounts = new Map<string, number>();
    const rayMin = { x: 0, y: 0, z: 0 };
    const rayMax = { x: 0, y: 0, z: 0 };
    const rayQueryBox: IAutoMovieWorldBounds = { min: rayMin, max: rayMax };
    const setRayBox = (pt: IAutoMovieVector3): IAutoMovieWorldBounds => {
      rayMin.x = pt.x < eye.x ? pt.x : eye.x;
      rayMin.y = pt.y < eye.y ? pt.y : eye.y;
      rayMin.z = pt.z < eye.z ? pt.z : eye.z;
      rayMax.x = pt.x > eye.x ? pt.x : eye.x;
      rayMax.y = pt.y > eye.y ? pt.y : eye.y;
      rayMax.z = pt.z > eye.z ? pt.z : eye.z;
      return rayQueryBox;
    };

    const getVertexBlockers = (vertex: IGridVertex): ReadonlySet<number> => {
      if (vertex.blockedBy !== undefined) return vertex.blockedBy;
      if (vertex.dist <= weldDistance(1) || demandCandidates.length === 0) {
        vertex.blockedBy = EMPTY_SET;
        return vertex.blockedBy;
      }
      const hits = new Set<number>();
      const near: readonly IDemandObstacle[] = candidateIndex
        ? candidateIndex(setRayBox(vertex.point))
        : demandCandidates;
      const maxT: number = vertex.dist - vertex.eps;
      for (const item of near) {
        if (sightBlockedAt(item, vertex.dir, vertex.eps, maxT) !== null)
          hits.add(item.index);
      }
      vertex.blockedBy = hits;
      return hits;
    };

    const makeRow = (rowIdx: number): IGridVertex[] => {
      const fv: number = rowIdx / g;
      const row: IGridVertex[] = new Array<IGridVertex>(g + 1);
      for (let i: number = 0; i <= g; ++i) {
        const pt: IAutoMovieVector3 = sampleGridPoint(i / g, fv);
        const dx: number = pt.x - eye.x;
        const dy: number = pt.y - eye.y;
        const dz: number = pt.z - eye.z;
        const dist: number = hypotBinary64(dx, dy, dz);
        row[i] = {
          point: pt,
          dist,
          eps: weldDistance(1 + dist),
          dir: dist > 0 ? { x: dx / dist, y: dy / dist, z: dz / dist } : ZERO_VEC,
          blockedBy: undefined,
        };
      }
      return row;
    };

    // Stream two rolling vertex rows so (g + 1)^2 distinct corners are evaluated instead of 4 * g^2.
    let prevRow: IGridVertex[] = makeRow(0);
    for (let j: number = 0; j < g; ++j) {
      const nextRow: IGridVertex[] = makeRow(j + 1);
      const fvMid: number = (j + 0.5) / g;
      for (let i: number = 0; i < g; ++i) {
        onRayCast?.();
        const targetPt: IAutoMovieVector3 = sampleGridPoint((i + 0.5) / g, fvMid);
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
        } else if (demandCandidates.length === 0) {
          ++visibleHits;
        } else {
          const eps: number = weldDistance(1 + dist);
          let nearestT: number = dist - eps;
          let hitId: string | null = null;
          const near: readonly IDemandObstacle[] = candidateIndex
            ? candidateIndex(setRayBox(targetPt))
            : demandCandidates;
          for (const item of near) {
            const t: number | null = sightBlockedAt(item, dir, eps, nearestT);
            if (t !== null && t < nearestT) {
              nearestT = t;
              hitId = item.prep.obstacle.id;
            }
          }
          if (hitId === null) {
            ++visibleHits;
          } else {
            blockerCounts.set(hitId, (blockerCounts.get(hitId) ?? 0) + 1);
          }
        }

        const v00: IGridVertex = prevRow[i]!;
        const v10: IGridVertex = prevRow[i + 1]!;
        const v11: IGridVertex = nextRow[i + 1]!;
        const v01: IGridVertex = nextRow[i]!;
        const corners: readonly [
          IAutoMovieVector3,
          IAutoMovieVector3,
          IAutoMovieVector3,
          IAutoMovieVector3,
        ] = [v00.point, v10.point, v11.point, v01.point];

        // 2. Exact algebraic cell certification (sound conservative bounds):
        // (a) Proven blocked if every surviving portal cone separates all 4 cell corners,
        //     OR if one single convex opaque obstacle intercepts all 4 corner rays before the cell.
        if (
          (targetCones !== null && !cornersIntersectAnyCone(eye, corners, targetCones)) ||
          (demandCandidates.length > 0 && cellVerticesBlockedBySingleObstacle(v00, v10, v11, v01, getVertexBlockers))
        ) {
          ++provenBlocked;
          continue;
        }

        // (b) Proven clear ONLY if ONE single surviving portal cone contains all 4 cell corners
        //     (same-cone containment) AND every candidate obstacle is proven disjoint from the
        //     cell's convex sight pyramid [eye, c00, c10, c11, c01].
        const sameConeContainsCell: boolean =
          targetCones === null ||
          targetCones.some((cone) => allVerticesInCone([v00, v10, v11, v01], cone));
        if (
          sameConeContainsCell &&
          (!hasBlockers || cellPyramidClearOfObstacles(eye, corners, demandCandidates, candidateIndex, possibleAreaBlockers))
        ) {
          ++provenClear;
        }
      }
      prevRow = nextRow;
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

  /** Solid occluder tested along surviving sight rays. It also hides what an eye inside it looks at. */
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

    let globalMin: number = Infinity;
    const rawBreaches: { start: number; end: number; minimumDistance: number }[] = [];

    for (let i: number = 0; i < samples.length - 1; ++i) {
      const s0 = samples[i]!;
      const s1 = samples[i + 1]!;
      const lb: number = segmentBoxLowerBound(s0.position, s1.position, bounds);
      const skipBreaches: boolean = lb >= minimumViewingDistance;
      if (skipBreaches && lb >= globalMin) continue;

      const dt: number = s1.time - s0.time;
      const seg = analyzeSegmentToBounds(
        s0.position,
        s1.position,
        bounds,
        minimumViewingDistance,
        skipBreaches,
      );
      if (seg.minDistance < globalMin) globalMin = seg.minDistance;
      for (const span of seg.breaches) {
        const start: number =
          span.u0 === 0 ? s0.time : span.u0 === 1 ? s1.time : s0.time + span.u0 * dt;
        const end: number =
          span.u1 === 0 ? s0.time : span.u1 === 1 ? s1.time : s0.time + span.u1 * dt;
        rawBreaches.push({
          start: Math.min(start, end),
          end: Math.max(start, end),
          minimumDistance: span.minDistance,
        });
      }
    }

    // Merge touching or overlapping breach spans across adjacent segments/subintervals
    // using exact endpoint ownership (no time-magnitude weld that merges across real gaps).
    const merged: IBackdropBreach[] = [];
    for (const b of rawBreaches) {
      const prev = merged.at(-1);
      if (prev && b.start <= prev.end) {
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

const ZERO_VEC: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const EMPTY_SET: ReadonlySet<number> = new Set<number>();
const AXES = ["x", "y", "z"] as const;

function pow2ShiftExponent(maxMag: number): number {
  if (maxMag <= 0 || maxMag === Infinity) return 0;
  const exp: number = ((highWord(maxMag) >>> 20) & 2047) - 1023;
  return Math.max(-960, Math.min(960, exp));
}

function segmentBoxLowerBound(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  bounds: IAutoMovieWorldBounds,
): number {
  const sMinX: number = Math.min(a.x, b.x);
  const sMaxX: number = Math.max(a.x, b.x);
  const sMinY: number = Math.min(a.y, b.y);
  const sMaxY: number = Math.max(a.y, b.y);
  const sMinZ: number = Math.min(a.z, b.z);
  const sMaxZ: number = Math.max(a.z, b.z);
  const dx: number = sMaxX < bounds.min.x ? bounds.min.x - sMaxX : sMinX > bounds.max.x ? sMinX - bounds.max.x : 0;
  const dy: number = sMaxY < bounds.min.y ? bounds.min.y - sMaxY : sMinY > bounds.max.y ? sMinY - bounds.max.y : 0;
  const dz: number = sMaxZ < bounds.min.z ? bounds.min.z - sMaxZ : sMinZ > bounds.max.z ? sMinZ - bounds.max.z : 0;
  return hypotBinary64(dx, dy, dz);
}

function analyzeSegmentToBounds(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  bounds: IAutoMovieWorldBounds,
  minimumViewingDistance: number,
  skipBreaches: boolean,
): {
  readonly minDistance: number;
  readonly breaches: readonly { readonly u0: number; readonly u1: number; readonly minDistance: number }[];
} {
  // A viewing limit much larger than the geometry must not shrink the squared distance to zero.
  const maxCoord: number = Math.max(
    Math.abs(a.x),
    Math.abs(a.y),
    Math.abs(a.z),
    Math.abs(b.x),
    Math.abs(b.y),
    Math.abs(b.z),
    Math.abs(bounds.min.x),
    Math.abs(bounds.max.x),
    Math.abs(bounds.min.y),
    Math.abs(bounds.max.y),
    Math.abs(bounds.min.z),
    Math.abs(bounds.max.z),
  );
  const exp0: number = pow2ShiftExponent(maxCoord);
  const invS0: number = exp0 === 0 ? 1 : powerOfTwo(-exp0);

  const ax: number = a.x * invS0;
  const ay: number = a.y * invS0;
  const az: number = a.z * invS0;
  const bx: number = b.x * invS0;
  const by: number = b.y * invS0;
  const bz: number = b.z * invS0;
  const minX: number = bounds.min.x * invS0;
  const maxX: number = bounds.max.x * invS0;
  const minY: number = bounds.min.y * invS0;
  const maxY: number = bounds.max.y * invS0;
  const minZ: number = bounds.min.z * invS0;
  const maxZ: number = bounds.max.z * invS0;
  const dx: number = bx - ax;
  const dy: number = by - ay;
  const dz: number = bz - az;

  // Collect ordered axis plane crossings u in (0, 1) (at most 6 splits => <= 7 pieces).
  const breaks: number[] = [0, 1];
  if (dx !== 0) {
    const u0: number = (minX - ax) / dx;
    const u1: number = (maxX - ax) / dx;
    if (u0 > 0 && u0 < 1) breaks.push(u0);
    if (u1 > 0 && u1 < 1) breaks.push(u1);
  }
  if (dy !== 0) {
    const u0: number = (minY - ay) / dy;
    const u1: number = (maxY - ay) / dy;
    if (u0 > 0 && u0 < 1) breaks.push(u0);
    if (u1 > 0 && u1 < 1) breaks.push(u1);
  }
  if (dz !== 0) {
    const u0: number = (minZ - az) / dz;
    const u1: number = (maxZ - az) / dz;
    if (u0 > 0 && u0 < 1) breaks.push(u0);
    if (u1 > 0 && u1 < 1) breaks.push(u1);
  }
  breaks.sort((x, y) => x - y);

  let minDist: number = Infinity;
  const breaches: { readonly u0: number; readonly u1: number; readonly minDistance: number }[] = [];
  const checkBreach: boolean = !skipBreaches && minimumViewingDistance > 0;

  for (let k: number = 0; k < breaks.length - 1; ++k) {
    const uA: number = breaks[k]!;
    const uB: number = breaks[k + 1]!;
    if (uB <= uA) continue;
    const uMid: number = (uA + uB) * 0.5;
    const oneMinusMid: number = 1 - uMid;

    // On (uA, uB), each axis distance is strictly affine: d_c(u) = c0 + c1 * u.
    const midX: number = oneMinusMid * ax + uMid * bx;
    let c0x: number = 0;
    let c1x: number = 0;
    if (midX < minX) {
      c0x = minX - ax;
      c1x = -dx;
    } else if (midX > maxX) {
      c0x = ax - maxX;
      c1x = dx;
    }

    const midY: number = oneMinusMid * ay + uMid * by;
    let c0y: number = 0;
    let c1y: number = 0;
    if (midY < minY) {
      c0y = minY - ay;
      c1y = -dy;
    } else if (midY > maxY) {
      c0y = ay - maxY;
      c1y = dy;
    }

    const midZ: number = oneMinusMid * az + uMid * bz;
    let c0z: number = 0;
    let c1z: number = 0;
    if (midZ < minZ) {
      c0z = minZ - az;
      c1z = -dz;
    } else if (midZ > maxZ) {
      c0z = az - maxZ;
      c1z = dz;
    }

    // Secondary exact power-of-two shift keeps local squared distances normal even for far-offset tiny segments.
    const localMag: number = Math.max(
      Math.abs(c0x),
      Math.abs(c1x),
      Math.abs(c0y),
      Math.abs(c1y),
      Math.abs(c0z),
      Math.abs(c1z),
    );
    const exp1: number = pow2ShiftExponent(localMag);
    const invS1: number = exp1 === 0 ? 1 : powerOfTwo(-exp1);
    const s0x: number = c0x * invS1;
    const s1x: number = c1x * invS1;
    const s0y: number = c0y * invS1;
    const s1y: number = c1y * invS1;
    const s0z: number = c0z * invS1;
    const s1z: number = c1z * invS1;

    const q2: number = s1x * s1x + s1y * s1y + s1z * s1z;
    const halfQ1: number = s0x * s1x + s0y * s1y + s0z * s1z;

    const evalSq = (u: number): number => {
      const vx: number = s0x + s1x * u;
      const vy: number = s0y + s1y * u;
      const vz: number = s0z + s1z * u;
      return vx * vx + vy * vy + vz * vz;
    };

    const uStar: number = q2 > 0 ? Math.max(uA, Math.min(uB, -halfQ1 / q2)) : uA;
    const startSq: number = evalSq(uA);
    const endSq: number = evalSq(uB);
    const subMinSq: number = Math.min(startSq, endSq, evalSq(uStar));
    const subMin: number = scaleByPowerOfTwo(Math.sqrt(Math.max(0, subMinSq)), exp0 + exp1);
    if (subMin < minDist) minDist = subMin;

    if (!checkBreach) continue;
    const r1Scale: number = scaleByPowerOfTwo(minimumViewingDistance, -exp0 - exp1);
    const rSq1: number = r1Scale * r1Scale;
    // A positive limit can square to zero even at a crossing of the backdrop.
    if (rSq1 === 0 ? subMin >= minimumViewingDistance : subMinSq >= rSq1) continue;

    // Squared distance is convex here. This also covers a limit whose square overflows.
    if (q2 === 0 || (startSq < rSq1 && endSq < rSq1)) {
      breaches.push({ u0: uA, u1: uB, minDistance: subMin });
    } else {
      // The nearest point is already inside the limit. Rounding can still close the
      // interval of a grazing pass, which then keeps that single point.
      let u0: number = uStar;
      let u1: number = uStar;
      // Shift to u = uMid + w and use Lagrange's identity + Citardauq roots for zero cancellation.
      const d0x: number = s0x + s1x * uMid;
      const d0y: number = s0y + s1y * uMid;
      const d0z: number = s0z + s1z * uMid;
      const crX: number = d0y * s1z - d0z * s1y;
      const crY: number = d0z * s1x - d0x * s1z;
      const crZ: number = d0x * s1y - d0y * s1x;
      const discQuarter: number = q2 * rSq1 - (crX * crX + crY * crY + crZ * crZ);
      if (discQuarter > 0) {
        const sqrtD: number = Math.sqrt(discQuarter);
        const halfB: number = d0x * s1x + d0y * s1y + d0z * s1z;
        const cMid: number = d0x * d0x + d0y * d0y + d0z * d0z - rSq1;
        const q: number = -(halfB + (halfB >= 0 ? sqrtD : -sqrtD));
        let w0: number;
        let w1: number;
        if (q === 0) {
          w0 = -sqrtD / q2;
          w1 = sqrtD / q2;
        } else {
          const wA: number = q / q2;
          const wB: number = cMid / q;
          w0 = wA < wB ? wA : wB;
          w1 = wA < wB ? wB : wA;
        }
        const b0: number = Math.max(uA, uMid + w0);
        const b1: number = Math.min(uB, uMid + w1);
        if (b1 > b0) {
          u0 = b0;
          u1 = b1;
        }
      }
      breaches.push({ u0, u1, minDistance: subMin });
    }
  }

  return { minDistance: minDist, breaches };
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
  boundaryById: ReadonlyMap<string, IAutoMovieSpaceLayer["boundaries"][number]>,
  openingById: ReadonlyMap<string, IAutoMovieSpaceLayer["openings"][number]>,
  closedOpaque: ReadonlySet<string>,
  dstSpace: string,
): string | null {
  if (closedOpaque.size === 0) return "wall";
  for (const id of closedOpaque) {
    const portal = openingById.get(id);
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

interface IGridVertex {
  readonly point: IAutoMovieVector3;
  readonly dist: number;
  readonly eps: number;
  readonly dir: IAutoMovieVector3;
  blockedBy: ReadonlySet<number> | undefined;
}

interface IPreparedObstacle {
  readonly obstacle: environmentSight.IObstacle;
  readonly toLocal: (p: IAutoMovieVector3) => IAutoMovieVector3;
  readonly toLocalDir: (d: IAutoMovieVector3) => IAutoMovieVector3;
  readonly worldCorners: readonly IAutoMovieVector3[];
}

interface IDemandObstacle {
  readonly index: number;
  readonly prep: IPreparedObstacle;
  readonly localEye: IAutoMovieVector3;
  readonly bounds: IAutoMovieWorldBounds;
  /** Depth up to which the eye only touches the solid. */
  readonly weld: number;
}

function prepareObstacle(obstacle: environmentSight.IObstacle): IPreparedObstacle {
  if (obstacle.kind === "sphere" || !obstacle.halfExtents) {
    const center = obstacle.frame.position;
    return {
      obstacle,
      toLocal: (p) => ({ x: p.x - center.x, y: p.y - center.y, z: p.z - center.z }),
      toLocalDir: (d) => d,
      worldCorners: [],
    };
  }
  const invFrame = inverse(obstacle.frame);
  const toLocal = preparePoint(invFrame);
  const invRot = inverseModule.inverse(obstacle.frame.rotation);
  const toLocalDir = (d: IAutoMovieVector3): IAutoMovieVector3 => rotateVector(invRot, d);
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
  return { obstacle, toLocal, toLocalDir, worldCorners };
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

function allVerticesInCone(
  vertices: readonly IGridVertex[],
  cone: sightCone.ICone | null,
): boolean {
  if (cone === null) return true;
  if (cone.rays.length === 0) return false;
  for (const v of vertices) {
    if (v.dist <= weldDistance(1)) continue;
    if (!sightCone.containsDirection(cone, v.dir)) return false;
  }
  return true;
}

/**
 * By convexity of a single box/sphere obstacle and of the sight pyramid, if all 4 corner
 * rays from `eye` to the cell corners hit the SAME obstacle strictly in front of the cell,
 * every interior ray of the cell is also blocked by that obstacle. This holds for an eye on
 * or in the obstacle too, whose corner rays each pass a point inside its matter.
 */
function cellVerticesBlockedBySingleObstacle(
  v00: IGridVertex,
  v10: IGridVertex,
  v11: IGridVertex,
  v01: IGridVertex,
  getBlockers: (v: IGridVertex) => ReadonlySet<number>,
): boolean {
  const s0 = getBlockers(v00);
  if (s0.size === 0) return false;
  const s1 = getBlockers(v10);
  if (s1.size === 0) return false;
  const s2 = getBlockers(v11);
  if (s2.size === 0) return false;
  const s3 = getBlockers(v01);
  if (s3.size === 0) return false;
  for (const idx of s0) {
    if (s1.has(idx) && s2.has(idx) && s3.has(idx)) return true;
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
  candidates: readonly IDemandObstacle[],
  candidateIndex: ((query: IAutoMovieWorldBounds) => readonly IDemandObstacle[]) | null,
  possibleAreaBlockers: readonly IAutoMovieWorldBounds[],
): boolean {
  if (candidates.length === 0 && possibleAreaBlockers.length === 0) return true;
  const pyrBounds: IAutoMovieWorldBounds = pointsBounds([eye, ...corners]);
  // A hull touching the bottom row cannot invalidate the clear cells above it.
  // Its bounding box alone can never certify a blocked cell.
  if (possibleAreaBlockers.some((b) => boundsOverlap(b, pyrBounds))) return false;
  const near: readonly IDemandObstacle[] = candidateIndex
    ? candidateIndex(pyrBounds)
    : candidates;
  if (near.length === 0) return true;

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
    const eaLen: number = hypotBinary64(eaX, eaY, eaZ);
    const ebLen: number = hypotBinary64(ebX, ebY, ebZ);
    let nx: number = eaY * ebZ - eaZ * ebY;
    let ny: number = eaZ * ebX - eaX * ebZ;
    let nz: number = eaX * ebY - eaY * ebX;
    const len: number = hypotBinary64(nx, ny, nz);
    if (len <= weldDistance(eaLen * ebLen)) continue;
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
  const uLen: number = hypotBinary64(uX, uY, uZ);
  const vLen: number = hypotBinary64(vX, vY, vZ);
  let fnX: number = uY * vZ - uZ * vY;
  let fnY: number = uZ * vX - uX * vZ;
  let fnZ: number = uX * vY - uY * vX;
  const fnLen: number = hypotBinary64(fnX, fnY, fnZ);
  if (fnLen > weldDistance(uLen * vLen)) {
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

  for (const item of near) {
    const { prep, localEye } = item;
    const obs = prep.obstacle;
    if (!candidateIndex && !boundsOverlap(obs.bounds, pyrBounds)) continue;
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
      // Also check obstacle's 3 local box slabs separating all 5 pyramid vertices using precomputed inverse.
      if (!separated && obs.halfExtents) {
        const p1 = prep.toLocal(corners[0]);
        const p2 = prep.toLocal(corners[1]);
        const p3 = prep.toLocal(corners[2]);
        const p4 = prep.toLocal(corners[3]);
        const { x: hx, y: hy, z: hz } = obs.halfExtents;
        const eps: number = weldDistance(1 + hx + hy + hz);
        const minLx: number = Math.min(localEye.x, p1.x, p2.x, p3.x, p4.x);
        const maxLx: number = Math.max(localEye.x, p1.x, p2.x, p3.x, p4.x);
        const minLy: number = Math.min(localEye.y, p1.y, p2.y, p3.y, p4.y);
        const maxLy: number = Math.max(localEye.y, p1.y, p2.y, p3.y, p4.y);
        const minLz: number = Math.min(localEye.z, p1.z, p2.z, p3.z, p4.z);
        const maxLz: number = Math.max(localEye.z, p1.z, p2.z, p3.z, p4.z);
        separated =
          maxLx < -hx - eps ||
          minLx > hx + eps ||
          maxLy < -hy - eps ||
          minLy > hy + eps ||
          maxLz < -hz - eps ||
          minLz > hz + eps;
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

function makeTargetGridSampler(
  region: environmentSight.IRegion,
  eye: IAutoMovieVector3,
): (fu: number, fv: number) => IAutoMovieVector3 {
  if (region.face) {
    const { origin, uAxis, vAxis, width, height } = region.face;
    return (uFrac: number, vFrac: number): IAutoMovieVector3 => {
      const u: number = (uFrac - 0.5) * width;
      const v: number = (vFrac - 0.5) * height;
      return {
        x: origin.x + u * uAxis.x + v * vAxis.x,
        y: origin.y + u * uAxis.y + v * vAxis.y,
        z: origin.z + u * uAxis.z + v * vAxis.z,
      };
    };
  }

  const { min, max } = region.bounds;
  const dx: number = eye.x - (min.x + max.x) * 0.5;
  const dy: number = eye.y - (min.y + max.y) * 0.5;
  const dz: number = eye.z - (min.z + max.z) * 0.5;
  const ax: number = Math.abs(dx);
  const ay: number = Math.abs(dy);
  const az: number = Math.abs(dz);
  const spanX: number = max.x - min.x;
  const spanY: number = max.y - min.y;
  const spanZ: number = max.z - min.z;

  if (az >= ax && az >= ay) {
    const faceZ: number = dz >= 0 ? max.z : min.z;
    return (fu: number, fv: number): IAutoMovieVector3 => ({
      x: min.x + fu * spanX,
      y: min.y + fv * spanY,
      z: faceZ,
    });
  }
  if (ax >= ay && ax >= az) {
    const faceX: number = dx >= 0 ? max.x : min.x;
    return (fu: number, fv: number): IAutoMovieVector3 => ({
      x: faceX,
      y: min.y + fv * spanY,
      z: min.z + fu * spanZ,
    });
  }
  const faceY: number = dy >= 0 ? max.y : min.y;
  return (fu: number, fv: number): IAutoMovieVector3 => ({
    x: min.x + fu * spanX,
    y: faceY,
    z: min.z + fv * spanZ,
  });
}

/**
 * First distance in `[near, far]` at which a solid stops a sight ray, or `null` where it does not.
 *
 * A solid that the eye touches or lies in stops the ray at `near` where the ray runs through its
 * matter. A ray that leaves from its face or runs along it stays free.
 */
function sightBlockedAt(
  { prep, localEye, weld }: IDemandObstacle,
  worldDir: IAutoMovieVector3,
  near: number,
  far: number,
): number | null {
  const { obstacle } = prep;
  let entry: number = -Infinity;
  let exit: number = far;
  if (obstacle.kind === "sphere") {
    const r: number = obstacle.radius ?? 0;
    const b: number =
      localEye.x * worldDir.x + localEye.y * worldDir.y + localEye.z * worldDir.z;
    const c: number =
      localEye.x * localEye.x + localEye.y * localEye.y + localEye.z * localEye.z - r * r;
    const disc: number = b * b - c;
    if (disc < 0) return null;
    const root: number = Math.sqrt(disc);
    entry = -b - root;
    exit = Math.min(far, root - b);
    if (entry > exit || exit < near) return null;
    if (entry >= near) return entry;
    const middle: number = (Math.max(0, entry) + exit) / 2;
    const depth: number = r - hypotBinary64(
      localEye.x + worldDir.x * middle,
      localEye.y + worldDir.y * middle,
      localEye.z + worldDir.z * middle,
    );
    return depth > weld ? near : null;
  }

  const h = obstacle.halfExtents;
  if (!h) return null;
  const localDir: IAutoMovieVector3 = prep.toLocalDir(worldDir);
  for (const axis of AXES) {
    const from: number = localEye[axis];
    const half: number = h[axis];
    if (localDir[axis] === 0) {
      if (from < -half || from > half) return null;
      continue;
    }
    const inv: number = 1 / localDir[axis];
    const a: number = (-half - from) * inv;
    const b: number = (half - from) * inv;
    const first: number = a > b ? b : a;
    const last: number = a > b ? a : b;
    if (first > entry) entry = first;
    if (last < exit) exit = last;
    if (entry > exit) return null;
  }
  if (exit < near) return null;
  if (entry >= near) return entry;
  // The middle of a chord lies in the matter wherever any part of the chord does.
  const middle: number = (Math.max(0, entry) + exit) / 2;
  for (const axis of AXES)
    if (h[axis] - Math.abs(localEye[axis] + localDir[axis] * middle) <= weld) return null;
  return near;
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

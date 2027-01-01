import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placeInRing } from "../planar-outline/placeInRing";
import { segmentsMeet } from "../planar-outline/segmentsMeet";
import type { IGroundMembership } from "./IGroundMembership";
import type { IGroundRule } from "./IGroundRule";
import { prepareGroundRule } from "./prepareGroundRule";
import { upwardNormal } from "./upwardNormal";

interface IRingEntry {
  readonly points: readonly { readonly x: number; readonly y: number }[];
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

interface IPreparedGround {
  readonly index: number;
  readonly surfaceId: string;
  readonly outer: IRingEntry;
  readonly holes: readonly IRingEntry[];
  readonly rule: IGroundRule;
  readonly isPlanar: boolean;
  readonly planeNormal: IAutoMovieVector3 | null;
  readonly planeOrigin: IAutoMovieVector3 | null;
  readonly originHeight: number;
  readonly slopeX: number;
  readonly slopeZ: number;
}

const PARALLEL_GUARD: number = 1e-12;
const TIE_EPS: number = 1e-12;

/**
 * Prepare footprint membership, analytic ray-plane intersection, and
 * conservative XZ box bounds once over an ordered list of environment grounds.
 *
 * Checks outer boundaries, holes, competing supports, nonplanar overlaps,
 * parallel incidence, and outward-rounded boundary uncertainty rather than
 * treating a height sample as proof of membership.
 */
export function prepareGroundMembership(
  grounds: readonly IAutoMovieEnvironmentGroundGeometry[],
): IGroundMembership {
  const prepared: readonly IPreparedGround[] = grounds.map((ground, index) => {
    const outer: IRingEntry = buildRing(ground.boundary);
    const holes: readonly IRingEntry[] = ground.holes.map(buildRing);
    const rule: IGroundRule = prepareGroundRule(ground.rule);
    const isPlanar: boolean =
      ground.rule.kind === "constant" || ground.rule.kind === "plane";
    const slopeX: number = ground.rule.kind === "plane" ? ground.rule.slopeX : 0;
    const slopeZ: number = ground.rule.kind === "plane" ? ground.rule.slopeZ : 0;
    const constant = ground.rule.kind === "constant";
    const origin = ground.rule.kind === "plane" ? ground.rule.originHeight : 0;
    const planeNormal: IAutoMovieVector3 | null = isPlanar
      ? upwardNormal(-slopeX, 1, -slopeZ)
      : null;
    let planeOrigin: IAutoMovieVector3 | undefined;
    return {
      index,
      surfaceId: ground.surfaceId,
      outer,
      holes,
      rule,
      isPlanar: isPlanar && planeNormal !== null,
      planeNormal,
      get planeOrigin(): IAutoMovieVector3 | null {
        if (planeNormal === null) return null;
        return (planeOrigin ??= { x: 0, y: this.originHeight, z: 0 });
      },
      get originHeight(): number {
        return constant ? rule.height(0, 0) : origin;
      },
      slopeX,
      slopeZ,
    };
  });

  const at = (
    x: number,
    z: number,
    rounding: number = 0,
  ): IGroundMembership.IPointResult => {
    const pt: { readonly x: number; readonly y: number } = { x, y: z };
    const pad: number = rounding > 0 ? 2 * rounding : 0;
    let firstInside:
      | { readonly ground: IPreparedGround; readonly onBoundary: boolean }
      | null = null;
    let firstHole: IPreparedGround | null = null;
    const competing: number[] = [];

    for (let i: number = 0; i < prepared.length; ++i) {
      const g: IPreparedGround = prepared[i]!;
      const o: IRingEntry = g.outer;
      if (
        x < o.minX - pad ||
        x > o.maxX + pad ||
        z < o.minZ - pad ||
        z > o.maxZ + pad
      ) {
        continue;
      }
      const outerPlace: -1 | 0 | 1 = placeInRing(pt, o.points, rounding);
      if (outerPlace < 0) continue;
      let inHole: boolean = false;
      let onHoleEdge: boolean = false;
      for (let h: number = 0; h < g.holes.length; ++h) {
        const hole: IRingEntry = g.holes[h]!;
        if (
          x < hole.minX - pad ||
          x > hole.maxX + pad ||
          z < hole.minZ - pad ||
          z > hole.maxZ + pad
        ) {
          continue;
        }
        const holePlace: -1 | 0 | 1 = placeInRing(pt, hole.points, rounding);
        if (holePlace > 0) {
          inHole = true;
          break;
        }
        if (holePlace === 0) onHoleEdge = true;
      }
      if (inHole) {
        if (firstHole === null) firstHole = g;
        continue;
      }
      if (firstInside === null) {
        firstInside = {
          ground: g,
          onBoundary: outerPlace === 0 || onHoleEdge,
        };
      } else {
        competing.push(g.index);
      }
    }

    if (firstInside !== null) {
      const sampled = firstInside.ground.rule.sample(x, z);
      return {
        status: "inside",
        index: firstInside.ground.index,
        surfaceId: firstInside.ground.surfaceId,
        height: sampled.height,
        normal: sampled.normal,
        onBoundary: firstInside.onBoundary,
        competing,
      };
    }
    if (firstHole !== null) {
      return {
        status: "hole",
        index: firstHole.index,
        surfaceId: firstHole.surfaceId,
        competing,
      };
    }
    return { status: "outside" };
  };

  const projectRay = (
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    minLambda: number = -Infinity,
    maxLambda: number = Infinity,
  ): IGroundMembership.IRayResult => {
    const gNorm: number = hypotBinary64(direction.x, direction.y, direction.z);
    if (!(gNorm > 0 && gNorm < Infinity)) {
      return { status: "unresolved", reason: "parallel", candidates: [] };
    }
    const finiteDomain: boolean =
      minLambda > -Infinity && maxLambda < Infinity && minLambda <= maxLambda;
    let rayMinX: number = -Infinity;
    let rayMaxX: number = Infinity;
    let rayMinZ: number = -Infinity;
    let rayMaxZ: number = Infinity;
    if (finiteDomain) {
      const x0: number = origin.x + minLambda * direction.x;
      const x1: number = origin.x + maxLambda * direction.x;
      const z0: number = origin.z + minLambda * direction.z;
      const z1: number = origin.z + maxLambda * direction.z;
      rayMinX = x0 < x1 ? x0 : x1;
      rayMaxX = x0 > x1 ? x0 : x1;
      rayMinZ = z0 < z1 ? z0 : z1;
      rayMaxZ = z0 > z1 ? z0 : z1;
    }

    const hits: {
      readonly ground: IPreparedGround;
      readonly lambda: number;
      readonly err: number;
      readonly point: IAutoMovieVector3;
      readonly normal: IAutoMovieVector3;
      readonly onBoundary: boolean;
    }[] = [];
    const nonplanarCandidates: number[] = [];
    const parallelCandidates: number[] = [];
    const uncertainCandidates: number[] = [];

    for (let i: number = 0; i < prepared.length; ++i) {
      const g: IPreparedGround = prepared[i]!;
      const o: IRingEntry = g.outer;
      if (
        finiteDomain &&
        (rayMaxX < o.minX ||
          rayMinX > o.maxX ||
          rayMaxZ < o.minZ ||
          rayMinZ > o.maxZ)
      ) {
        continue;
      }
      if (!g.isPlanar || g.planeNormal === null || g.planeOrigin === null) {
        nonplanarCandidates.push(g.index);
        continue;
      }
      const n: IAutoMovieVector3 = g.planeNormal;
      const q: IAutoMovieVector3 = g.planeOrigin;
      const denom: number =
        n.x * direction.x + n.y * direction.y + n.z * direction.z;
      const absDenom: number = Math.abs(denom);
      if (!(absDenom > PARALLEL_GUARD * gNorm)) {
        parallelCandidates.push(g.index);
        continue;
      }
      const numer: number =
        n.x * (q.x - origin.x) +
        n.y * (q.y - origin.y) +
        n.z * (q.z - origin.z);
      const lambda: number = numer / denom;
      const numMag: number =
        Math.abs(origin.x) +
        Math.abs(origin.y) +
        Math.abs(origin.z) +
        Math.abs(q.y) +
        1;
      const lambdaErr: number =
        (32 * Number.EPSILON * (Math.abs(numer) + numMag + Math.abs(lambda) * absDenom)) /
        absDenom;

      if (lambda + lambdaErr < minLambda || lambda - lambdaErr > maxLambda) {
        continue;
      }
      if (
        (minLambda > -Infinity && lambda - lambdaErr < minLambda) ||
        (maxLambda < Infinity && lambda + lambdaErr > maxLambda)
      ) {
        uncertainCandidates.push(g.index);
        continue;
      }

      const px: number = origin.x + lambda * direction.x;
      const py: number = origin.y + lambda * direction.y;
      const pz: number = origin.z + lambda * direction.z;
      const posErr: number =
        lambdaErr * gNorm +
        16 * Number.EPSILON * (Math.abs(px) + Math.abs(pz) + Math.abs(origin.x) + Math.abs(origin.z) + 1);
      if (
        px < o.minX - 2 * posErr ||
        px > o.maxX + 2 * posErr ||
        pz < o.minZ - 2 * posErr ||
        pz > o.maxZ + 2 * posErr
      ) {
        continue;
      }

      const pt: { readonly x: number; readonly y: number } = { x: px, y: pz };
      const exactOuter: -1 | 0 | 1 = placeInRing(pt, o.points, 0);
      const wideOuter: -1 | 0 | 1 = placeInRing(pt, o.points, posErr);
      if (wideOuter < 0) continue;
      if (wideOuter === 0 && exactOuter !== 0) {
        uncertainCandidates.push(g.index);
        continue;
      }
      let inHole: boolean = false;
      let holeUncertain: boolean = false;
      let onHoleEdge: boolean = false;
      for (let h: number = 0; h < g.holes.length; ++h) {
        const hole: IRingEntry = g.holes[h]!;
        if (
          px < hole.minX - 2 * posErr ||
          px > hole.maxX + 2 * posErr ||
          pz < hole.minZ - 2 * posErr ||
          pz > hole.maxZ + 2 * posErr
        ) {
          continue;
        }
        const exactHole: -1 | 0 | 1 = placeInRing(pt, hole.points, 0);
        const wideHole: -1 | 0 | 1 = placeInRing(pt, hole.points, posErr);
        if (exactHole > 0) {
          inHole = true;
          break;
        }
        if (wideHole === 0 && exactHole !== 0) {
          holeUncertain = true;
          break;
        }
        if (exactHole === 0) onHoleEdge = true;
      }
      if (holeUncertain) {
        uncertainCandidates.push(g.index);
        continue;
      }
      if (inHole) continue;
      hits.push({
        ground: g,
        lambda,
        err: lambdaErr,
        point: { x: px, y: py, z: pz },
        normal: { x: n.x, y: n.y, z: n.z },
        onBoundary: exactOuter === 0 || onHoleEdge,
      });
    }

    if (nonplanarCandidates.length > 0) {
      return {
        status: "unresolved",
        reason: "nonplanar",
        candidates: nonplanarCandidates,
      };
    }
    if (parallelCandidates.length > 0) {
      return {
        status: "unresolved",
        reason: "parallel",
        candidates: parallelCandidates,
      };
    }
    if (uncertainCandidates.length > 0) {
      return {
        status: "unresolved",
        reason: "uncertain",
        candidates: uncertainCandidates,
      };
    }
    if (hits.length === 0) return { status: "miss" };

    hits.sort((a, b) => a.lambda - b.lambda);
    const best = hits[0]!;
    if (hits.length > 1) {
      const second = hits[1]!;
      const tieMargin: number =
        best.err + second.err + TIE_EPS * (Math.abs(best.lambda) + 1);
      if (second.lambda - best.lambda <= tieMargin) {
        const tied: number[] = [best.ground.index];
        for (let k: number = 1; k < hits.length; ++k) {
          if (hits[k]!.lambda - best.lambda <= tieMargin)
            tied.push(hits[k]!.ground.index);
        }
        return {
          status: "unresolved",
          reason: "tie",
          candidates: tied,
        };
      }
    }
    const competing: number[] = [];
    for (let k: number = 1; k < hits.length; ++k)
      competing.push(hits[k]!.ground.index);
    return {
      status: "hit",
      index: best.ground.index,
      surfaceId: best.ground.surfaceId,
      lambda: best.lambda,
      point: best.point,
      normal: best.normal,
      onBoundary: best.onBoundary,
      competing,
    };
  };

  const boundBox = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
  ): IGroundMembership.IBoxResult => {
    const loX: number = minX < maxX ? minX : maxX;
    const hiX: number = minX > maxX ? minX : maxX;
    const loZ: number = minZ < maxZ ? minZ : maxZ;
    const hiZ: number = minZ > maxZ ? minZ : maxZ;

    const overlapping: IPreparedGround[] = [];
    for (let i: number = 0; i < prepared.length; ++i) {
      const g: IPreparedGround = prepared[i]!;
      const o: IRingEntry = g.outer;
      if (hiX < o.minX || loX > o.maxX || hiZ < o.minZ || loZ > o.maxZ)
        continue;
      overlapping.push(g);
    }
    if (overlapping.length === 0) return { status: "outside" };
    if (overlapping.length > 1) {
      return {
        status: "unresolved",
        reason: "multiple",
        candidates: overlapping.map((g) => g.index),
      };
    }
    const g: IPreparedGround = overlapping[0]!;
    if (!g.isPlanar || g.planeNormal === null) {
      return {
        status: "unresolved",
        reason: "nonplanar",
        candidates: [g.index],
      };
    }

    // Any hole overlapping the query box prevents a hole-free single-plane certificate.
    for (let h: number = 0; h < g.holes.length; ++h) {
      const hole: IRingEntry = g.holes[h]!;
      if (!(hiX < hole.minX || loX > hole.maxX || hiZ < hole.minZ || loZ > hole.maxZ)) {
        return {
          status: "unresolved",
          reason: "hole",
          candidates: [g.index],
        };
      }
    }

    // Certify all 4 corners lie inside outer boundary and no outer boundary edge crosses the box.
    const corners: readonly { readonly x: number; readonly y: number }[] = [
      { x: loX, y: loZ },
      { x: hiX, y: loZ },
      { x: hiX, y: hiZ },
      { x: loX, y: hiZ },
    ];
    for (let c: number = 0; c < 4; ++c) {
      if (placeInRing(corners[c]!, g.outer.points, 0) < 0) {
        return {
          status: "unresolved",
          reason: "edge",
          candidates: [g.index],
        };
      }
    }
    if (ringIntersectsBox(g.outer.points, loX, hiX, loZ, hiZ, corners)) {
      return {
        status: "unresolved",
        reason: "edge",
        candidates: [g.index],
      };
    }

    // Outward-rounded planar height enclosure across the 4 corners.
    let minH: number = Infinity;
    let maxH: number = -Infinity;
    for (let c: number = 0; c < 4; ++c) {
      const cx: number = corners[c]!.x;
      const cz: number = corners[c]!.y;
      const h: number = g.rule.height(cx, cz);
      const err: number =
        16 * Number.EPSILON * (Math.abs(g.originHeight) + Math.abs(g.slopeX * cx) + Math.abs(g.slopeZ * cz) + 1);
      if (h - err < minH) minH = h - err;
      if (h + err > maxH) maxH = h + err;
    }
    return {
      status: "single_plane",
      index: g.index,
      surfaceId: g.surfaceId,
      minHeight: minH,
      maxHeight: maxH,
      normal: { x: g.planeNormal.x, y: g.planeNormal.y, z: g.planeNormal.z },
    };
  };

  return {
    count: prepared.length,
    at,
    projectRay,
    boundBox,
  };
}

function buildRing(
  ring: readonly IAutoMovieEnvironmentPlanPoint[],
): IRingEntry {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  const points: { readonly x: number; readonly y: number }[] = new Array(
    ring.length,
  );
  for (let i: number = 0; i < ring.length; ++i) {
    const p: IAutoMovieEnvironmentPlanPoint = ring[i]!;
    const x: number = p.x;
    const z: number = p.z;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    points[i] = { x, y: z };
  }
  return { points, minX, maxX, minZ, maxZ };
}

/**
 * Returns true if any vertex of `ring` lies inside the box or any edge of `ring`
 * intersects any of the 4 edges of the box (strictly certifying concave boundaries
 * cannot intrude into `[loX, hiX] x [loZ, hiZ]`).
 */
function ringIntersectsBox(
  ring: readonly { readonly x: number; readonly y: number }[],
  loX: number,
  hiX: number,
  loZ: number,
  hiZ: number,
  boxCorners: readonly { readonly x: number; readonly y: number }[],
): boolean {
  const n: number = ring.length;
  for (let i: number = 0; i < n; ++i) {
    const a = ring[i]!;
    const b = ring[i + 1 === n ? 0 : i + 1]!;
    if (a.x > loX && a.x < hiX && a.y > loZ && a.y < hiZ) return true;
    const edgeMinX: number = a.x < b.x ? a.x : b.x;
    const edgeMaxX: number = a.x > b.x ? a.x : b.x;
    const edgeMinZ: number = a.y < b.y ? a.y : b.y;
    const edgeMaxZ: number = a.y > b.y ? a.y : b.y;
    if (edgeMaxX < loX || edgeMinX > hiX || edgeMaxZ < loZ || edgeMinZ > hiZ)
      continue;
    for (let e: number = 0; e < 4; ++e) {
      if (segmentsMeet(a, b, boxCorners[e]!, boxCorners[(e + 1) & 3]!, 0))
        return true;
    }
  }
  return false;
}

import type {
  IAutoMovieModelPart,
  IAutoMoviePlanarRegion,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import { weldDistance } from "../mesh-topology/weldDistance";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { ISeparation } from "../shape-separation/ISeparation";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { separateCores } from "../shape-separation/separateCores";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { EnvironmentFault } from "./EnvironmentFault";

const TWO_PI: number = 2 * Math.PI;
const hull2D = prepareVertices("x", "y");

/**
 * Compiled plan outline union, exact Minkowski gap offset (with circular corner arcs),
 * keyed station placement and signed solid clearance measurement for `outline` relations.
 */
export namespace outlineStations {
  /** One compiled host piece contributing to an outline relation. */
  export interface IHost {
    readonly id: string;
    readonly model: IEnvironmentInput.IModel;
    readonly pose: IAutoMovieRigidTransform;
  }

  /** One sampled point on the offset outline with its outward unit plan normal. */
  export interface ISample {
    readonly position: { readonly x: number; readonly z: number };
    readonly outward: { readonly x: number; readonly z: number };
  }

  /** Exact offset outline curve supporting arc-length queries. */
  export interface ICurve {
    readonly length: number;
    sample(distance: number): ISample;
  }

  /** Placed station for one authored key along an offset outline. */
  export interface IStation {
    readonly key: string;
    readonly position: { readonly x: number; readonly z: number };
    readonly outward: { readonly x: number; readonly z: number };
    readonly heading: number;
  }

  /**
   * Read the compiled plan outline of one host or the common union outline of
   * multiple touching hosts, and construct its exact Minkowski offset at `gap`.
   */
  export function fromHosts(
    hosts: readonly IHost[],
    gap: number,
    location: readonly string[] = [],
  ): ICurve {
    const safeGap: number = Math.max(0, gap);
    if (hosts.length === 1) {
      const circle = tryExactCircle(hosts[0]!);
      if (circle !== null) {
        const radius: number = circle.radius + safeGap;
        const length: number = TWO_PI * radius;
        return {
          length,
          sample(distance: number): ISample {
            const wrapped: number = wrapDistance(distance, length);
            const phi: number = radius > 0 ? wrapped / radius : 0;
            const nx: number = cosBinary64(phi);
            const nz: number = sinBinary64(phi);
            return {
              position: { x: circle.cx + radius * nx, z: circle.cz + radius * nz },
              outward: { x: nx, z: nz },
            };
          },
        };
      }
    }

    const regions: IAutoMoviePlanarRegion[] = [];
    for (const host of hosts) {
      const plan = hostPlanRegions(host);
      if (!plan.length)
        throw new EnvironmentFault(location, "No compiled plan geometry for outline host " + host.id);
      regions.push(...plan);
    }

    const combined = combinePlanarRegions(regions, [], "union");
    if (!combined.success || combined.value.length !== 1) {
      const names = hosts.map((host) => host.id).join(", ");
      const faults = combined.success ? "" : combined.errors.map((error) =>
        " " + error.path + " " + error.reason).join("");
      throw new EnvironmentFault(
        location,
        "Outline hosts need one common boundary: " + names + "." + faults,
        undefined,
        "Choose touching hosts that share one perimeter.",
      );
    }
    const ccw = simplifyCollinear(normalizeCcw(combined.value[0]!.outer));
    return buildOffsetCurve(ccw, safeGap);
  }

  /** Place ordered keys along `curve`, returning fitted stations and any keys that do not fit. */
  export function placeKeys(props: {
    readonly curve: ICurve;
    readonly keys: readonly [string, ...string[]];
    readonly facing: "toward" | "away";
    readonly spacing?: number;
  }): {
    readonly stations: readonly IStation[];
    readonly unfitted: readonly string[];
  } {
    const { curve, keys, facing, spacing } = props;
    const tol: number = weldDistance(1 + curve.length);
    let step: number;
    let fitCount: number;
    if (spacing === undefined) {
      fitCount = keys.length;
      step = curve.length / keys.length;
    } else {
      step = spacing;
      fitCount = Math.min(keys.length, Math.max(0, Math.floor((curve.length + tol) / spacing)));
    }

    const stations: IStation[] = [];
    for (let i: number = 0; i < fitCount; ++i) {
      const sampled: ISample = curve.sample(i * step);
      const nx: number = sampled.outward.x;
      const nz: number = sampled.outward.z;
      const heading: number = facing === "toward"
        ? atan2Binary64(-nx, -nz) * RAD2DEG
        : atan2Binary64(nx, nz) * RAD2DEG;
      stations.push({
        key: keys[i]!,
        position: sampled.position,
        outward: sampled.outward,
        heading,
      });
    }
    return {
      stations,
      unfitted: keys.slice(fitCount),
    };
  }

  /**
   * Compute exact minimum signed solid separation (metres) between a placed member
   * and its host pieces. Positive values indicate clear separation; negative values
   * indicate penetration depth (for example `-0.1` for `0.1 m` overlap).
   */
  export function solidSeparation(
    memberCores: readonly ISeparationCore[],
    memberPose: IAutoMovieRigidTransform,
    hosts: readonly { readonly cores: readonly ISeparationCore[]; readonly pose: IAutoMovieRigidTransform }[],
  ): number {
    const allHostCores: ISeparationCore[] = hosts.flatMap((h) => h.cores);
    if (memberCores.length === 0 || allHostCores.length === 0) return Infinity;
    const work: ISeparationWorkspace = createSeparationWorkspace([...memberCores, ...allHostCores]);
    const out: ISeparation = createSeparation();
    const placedMember: Float64Array = packPose(memberPose);
    let least: number = Infinity;

    for (const host of hosts) {
      const placedHost: Float64Array = packPose(host.pose);
      for (const a of memberCores) {
        for (const b of host.cores) {
          if (separateCores(a, placedMember, 0, b, placedHost, 0, Infinity, work, out)) {
            if (out.distance < least) least = out.distance;
          }
        }
      }
    }
    return least;
  }
}

interface ICurveSegment {
  readonly kind: "line" | "arc";
  readonly length: number;
  readonly start: number;
  // Line fields
  readonly ax?: number;
  readonly az?: number;
  readonly bx?: number;
  readonly bz?: number;
  readonly nx?: number;
  readonly nz?: number;
  // Arc fields
  readonly cx?: number;
  readonly cz?: number;
  readonly radius?: number;
  readonly phi0?: number;
  readonly dPhi?: number;
}

function buildOffsetCurve(
  loop: readonly IAutoMovieVector2[],
  gap: number,
): outlineStations.ICurve {
  const n: number = loop.length;
  interface IEdge {
    readonly a: IAutoMovieVector2;
    readonly b: IAutoMovieVector2;
    readonly nx: number;
    readonly nz: number;
    startX: number;
    startZ: number;
    endX: number;
    endZ: number;
  }
  const edges: IEdge[] = [];
  for (let i: number = 0; i < n; ++i) {
    const a = loop[i]!;
    const b = loop[(i + 1) % n]!;
    const dx: number = b.x - a.x;
    const dz: number = b.y - a.y;
    const len: number = hypotBinary64(dx, dz);
    if (len <= 0) continue;
    // For CCW polygon in (x, z), outward normal is (dz / len, -dx / len).
    const nx: number = dz / len;
    const nz: number = -dx / len;
    edges.push({
      a,
      b,
      nx,
      nz,
      startX: a.x + gap * nx,
      startZ: a.y + gap * nz,
      endX: b.x + gap * nx,
      endZ: b.y + gap * nz,
    });
  }

  const m: number = edges.length;
  const segments: ICurveSegment[] = [];
  const cornerArcs: (ICurveSegment | null)[] = new Array<ICurveSegment | null>(m).fill(null);

  // Classify each corner between edge prev -> edge curr.
  for (let i: number = 0; i < m; ++i) {
    const prev = edges[(i + m - 1) % m]!;
    const curr = edges[i]!;
    const cross: number = prev.nx * curr.nz - prev.nz * curr.nx;
    const dot: number = prev.nx * curr.nx + prev.nz * curr.nz;
    if (cross > 1e-12 && gap > 0) {
      const phi0: number = atan2Binary64(prev.nz, prev.nx);
      let dPhi: number = atan2Binary64(cross, dot);
      if (dPhi < 0) dPhi += TWO_PI;
      cornerArcs[i] = {
        kind: "arc",
        length: gap * dPhi,
        start: 0,
        cx: curr.a.x,
        cz: curr.a.y,
        radius: gap,
        phi0,
        dPhi,
      };
    } else if (cross < -1e-12 && gap > 0) {
      // Reflex corner: intersect offset lines of prev and curr.
      const p1x: number = prev.startX;
      const p1z: number = prev.startZ;
      const d1x: number = prev.endX - prev.startX;
      const d1z: number = prev.endZ - prev.startZ;
      const p2x: number = curr.startX;
      const p2z: number = curr.startZ;
      const d2x: number = curr.endX - curr.startX;
      const d2z: number = curr.endZ - curr.startZ;
      const denom: number = d1x * d2z - d1z * d2x;
      if (Math.abs(denom) > 1e-12) {
        const t: number = ((p2x - p1x) * d2z - (p2z - p1z) * d2x) / denom;
        const ix: number = p1x + t * d1x;
        const iz: number = p1z + t * d1z;
        prev.endX = ix;
        prev.endZ = iz;
        curr.startX = ix;
        curr.startZ = iz;
      }
    }
  }

  let totalLength: number = 0;
  for (let i: number = 0; i < m; ++i) {
    const arc = cornerArcs[i];
    if (arc && arc.length > 0) {
      segments.push({ ...arc, start: totalLength });
      totalLength += arc.length;
    }
    const edge = edges[i]!;
    const len: number = hypotBinary64(edge.endX - edge.startX, edge.endZ - edge.startZ);
    if (len > 0) {
      segments.push({
        kind: "line",
        length: len,
        start: totalLength,
        ax: edge.startX,
        az: edge.startZ,
        bx: edge.endX,
        bz: edge.endZ,
        nx: edge.nx,
        nz: edge.nz,
      });
      totalLength += len;
    }
  }

  return {
    length: totalLength,
    sample(distance: number): outlineStations.ISample {
      const s: number = wrapDistance(distance, totalLength);
      let seg: ICurveSegment = segments[segments.length - 1]!;
      for (let i: number = 0; i < segments.length; ++i) {
        const candidate = segments[i]!;
        if (s <= candidate.start + candidate.length || i === segments.length - 1) {
          seg = candidate;
          break;
        }
      }
      const local: number = Math.max(0, Math.min(seg.length, s - seg.start));
      const u: number = seg.length > 0 ? local / seg.length : 0;
      if (seg.kind === "line") {
        return {
          position: {
            x: seg.ax! + u * (seg.bx! - seg.ax!),
            z: seg.az! + u * (seg.bz! - seg.az!),
          },
          outward: { x: seg.nx!, z: seg.nz! },
        };
      }
      const phi: number = seg.phi0! + u * seg.dPhi!;
      const nx: number = cosBinary64(phi);
      const nz: number = sinBinary64(phi);
      return {
        position: {
          x: seg.cx! + seg.radius! * nx,
          z: seg.cz! + seg.radius! * nz,
        },
        outward: { x: nx, z: nz },
      };
    },
  };
}

const IDENTITY_TRANSFORM = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
} as const;

function tryExactCircle(
  host: outlineStations.IHost,
): { readonly cx: number; readonly cz: number; readonly radius: number } | null {
  const parts: readonly IAutoMovieModelPart[] = host.model.scene.parts;
  if (parts.length === 0) return null;
  const toRoom = preparePoint(host.pose);
  let cx: number | null = null;
  let cz: number | null = null;
  let maxRadius: number = 0;
  const tol: number = 1e-9;

  for (const part of parts) {
    if (part.geometry.type !== "primitive") return null;
    const shape = part.geometry.shape;
    if (shape.type !== "cylinder" && shape.type !== "sphere" && shape.type !== "capsule" && shape.type !== "cone") {
      return null;
    }
    const transform = part.transform ?? IDENTITY_TRANSFORM;
    if (shape.type === "cylinder") {
      const axis = rotateVector(host.pose.rotation,
        rotateVector(transform.rotation, { x: 0, y: 1, z: 0 }));
      if (axis.x !== 0 || axis.z !== 0 || Math.abs(transform.scale.x) !== Math.abs(transform.scale.z))
        return null;
    }
    const scaleXZ: number = Math.max(Math.abs(transform.scale.x), Math.abs(transform.scale.z));
    const r: number = shape.radius * scaleXZ;
    const worldCenter: IAutoMovieVector3 = toRoom(transform.translation);
    if (cx === null || cz === null) {
      cx = worldCenter.x;
      cz = worldCenter.z;
    } else if (hypotBinary64(worldCenter.x - cx, worldCenter.z - cz) > tol) {
      return null;
    }
    if (r > maxRadius) maxRadius = r;
  }
  if (cx === null || cz === null || maxRadius <= 0) return null;
  return { cx, cz, radius: maxRadius };
}

function hostPlanRegions(host: outlineStations.IHost): IAutoMoviePlanarRegion[] {
  const out: IAutoMoviePlanarRegion[] = [];
  const compose = prepareCompose(host.pose);

  for (const part of host.model.scene.parts) {
    const transform = part.transform ?? IDENTITY_TRANSFORM;
    const partFrame: IAutoMovieRigidTransform = compose({
      position: transform.translation,
      rotation: transform.rotation,
    });
    const map = preparePoint(partFrame);
    const sx: number = transform.scale.x;
    const sy: number = transform.scale.y;
    const sz: number = transform.scale.z;

    if (part.geometry.type === "primitive") {
      const shape = part.geometry.shape;
      if (shape.type === "box") {
        const hx: number = (shape.width * sx) / 2;
        const hy: number = (shape.height * sy) / 2;
        const hz: number = (shape.depth * sz) / 2;
        const pts: IAutoMovieVector2[] = [];
        for (const dx of [-hx, hx]) {
          for (const dy of [-hy, hy]) {
            for (const dz of [-hz, hz]) {
              const p = map({ x: dx, y: dy, z: dz });
              pts.push({ x: p.x, y: p.z });
            }
          }
        }
        const hull = hull2D(pts);
        if (hull.length >= 3) out.push({ outer: normalizeCcw(hull) });
        continue;
      }
      if (shape.type === "cylinder") {
        // The projection is the convex hull of both end rims. With 64 chords
        // the radial error is at most 1 - cos(pi / 64), under 0.121% per rim.
        const pts: IAutoMovieVector2[] = [];
        const half = shape.height * sy / 2;
        for (let i = 0; i < 64; ++i) {
          const angle = i * TWO_PI / 64;
          const x = shape.radius * sx * cosBinary64(angle);
          const z = shape.radius * sz * sinBinary64(angle);
          for (const y of [-half, half]) {
            const point = map({ x, y, z });
            pts.push({ x: point.x, y: point.z });
          }
        }
        const hull = hull2D(pts);
        if (hull.length >= 3) out.push({ outer: normalizeCcw(hull) });
        continue;
      }
      if (shape.type === "sphere" || shape.type === "capsule" || shape.type === "cone") {
        const r: number = shape.radius * Math.max(Math.abs(sx), Math.abs(sz));
        const segments: number = 32;
        const ring: IAutoMovieVector2[] = [];
        for (let i: number = 0; i < segments; ++i) {
          const phi: number = (i * TWO_PI) / segments;
          const p = map({ x: r * cosBinary64(phi), y: 0, z: r * sinBinary64(phi) });
          ring.push({ x: p.x, y: p.z });
        }
        out.push({ outer: normalizeCcw(ring) });
        continue;
      }
    }

    if (part.geometry.type === "mesh" && part.geometry.mesh.positions.length >= 9) {
      const pts: IAutoMovieVector2[] = [];
      const pos = part.geometry.mesh.positions;
      for (let i: number = 0; i < pos.length; i += 3) {
        const p = map({ x: pos[i]! * sx, y: pos[i + 1]! * sy, z: pos[i + 2]! * sz });
        pts.push({ x: p.x, y: p.z });
      }
      const hull = hull2D(pts);
      if (hull.length >= 3) out.push({ outer: normalizeCcw(hull) });
    }
  }
  return out;
}

function normalizeCcw(ring: readonly IAutoMovieVector2[]): IAutoMovieVector2[] {
  const copy = ring.map((p) => ({ x: p.x, y: p.y }));
  if (measurePlanarArea(copy) < 0) copy.reverse();
  return copy;
}

function simplifyCollinear(ring: readonly IAutoMovieVector2[]): IAutoMovieVector2[] {
  const pts: IAutoMovieVector2[] = [];
  const tol: number = 1e-9;
  for (const p of ring) {
    const prev = pts.at(-1);
    if (!prev || hypotBinary64(p.x - prev.x, p.y - prev.y) > tol) pts.push(p);
  }
  if (pts.length > 1 && hypotBinary64(pts[0]!.x - pts.at(-1)!.x, pts[0]!.y - pts.at(-1)!.y) <= tol) {
    pts.pop();
  }
  if (pts.length <= 3) return pts;
  const kept: IAutoMovieVector2[] = [];
  const n: number = pts.length;
  for (let i: number = 0; i < n; ++i) {
    const a = pts[(i + n - 1) % n]!;
    const b = pts[i]!;
    const c = pts[(i + 1) % n]!;
    const abx: number = b.x - a.x;
    const aby: number = b.y - a.y;
    const bcx: number = c.x - b.x;
    const bcy: number = c.y - b.y;
    const lab: number = hypotBinary64(abx, aby);
    const lbc: number = hypotBinary64(bcx, bcy);
    if (lab <= tol || lbc <= tol) continue;
    const sinTheta: number = Math.abs(abx * bcy - aby * bcx) / (lab * lbc);
    const dotTheta: number = (abx * bcx + aby * bcy) / (lab * lbc);
    if (sinTheta <= 1e-7 && dotTheta > 0) continue;
    kept.push(b);
  }
  return kept.length >= 3 ? kept : pts;
}

function wrapDistance(distance: number, length: number): number {
  if (length <= 0) return 0;
  const rem: number = distance % length;
  return rem < 0 ? rem + length : rem;
}

function packPose({ position, rotation }: IAutoMovieRigidTransform): Float64Array {
  return Float64Array.of(
    position.x,
    position.y,
    position.z,
    rotation.x,
    rotation.y,
    rotation.z,
    rotation.w,
  );
}

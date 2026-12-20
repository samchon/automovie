import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanGlobeRadius } from "./IHumanGlobeRadius";
import type { IHumanGlobeRadiusBound } from "./IHumanGlobeRadiusBound";
import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidSample } from "./IHumanLidSample";

/**
 * Bind virtual collision samples along the lining's edges.
 *
 * The shortest radius of the chord and the least clearance from a
 * nonspherical globe can occur at different parameters. Minimize clearance
 * along the chord by Brent's method (1973, chapter 5). At a penetration,
 * distribute the displacement back to the two endpoints by barycentric
 * weight divided by the sum of squared free weights (PhysX 5e42a5f1,
 * SwCollision::collideVirtualParticles, and PositionBasedDynamics 10a70bc1,
 * solve_EdgePointDistanceConstraint). The posterior margin is pinned.
 * Re-evaluate the minimum after each projection since its location can move.
 *
 * Derived contact offset (PhysX, Advanced Collision Detection, shape
 * offsets): the least clearance over the closed edges at rest.
 * This leaves the thinnest available film between a chord and the globe,
 * including when the adjacent triangle extends inward past that chord.
 * If a coarse rest mesh already pierces the globe, it supports no positive
 * offset. Its intersecting chords cannot supply a seated contact target.
 *
 * @param points Material samples around the globe.
 * @param indices Lining triangles in skin vertex indices.
 * @param margin Posterior vertices subject to the blink constraint.
 * @param radius Globe radius at rest.
 * @returns The projection of a posed lining, in place.
 */
export function prepareHumanLidChords(
  points: ReadonlyMap<number, IHumanLidPoint>,
  indices: readonly number[],
  margin: ReadonlyMap<number, number>,
  radius: IHumanGlobeRadius,
): (
  samples: ReadonlyMap<number, IHumanLidSample>,
  surface: IHumanGlobeRadius,
) => void {
  function nearest(
    p: AutoMovieVector3Tuple,
    q: AutoMovieVector3Tuple,
    start: number,
    end: number,
    surface: IHumanGlobeRadius,
  ): AutoMovieGeometryMath.IBracketedMinimumResult {
    // Brent samples the interior. Include the two endpoints explicitly
    // as for Three.js Line3.closestPointToPointParameter with clamping.
    const length: number = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (length === 0) return { at: 0, value: start };
    function evalClearance(t: number): number {
      const u: number = 1 - t;
      const x: number = u * p[0] + t * q[0];
      const y: number = u * p[1] + t * q[1];
      const z: number = u * p[2] + t * q[2];
      return Math.hypot(x, y, z) - surface(x, y, z);
    }
    // Convert the picometre depth resolution to a fraction of this edge.
    const inner: AutoMovieGeometryMath.IBracketedMinimumResult =
      AutoMovieGeometryMath.bracketedMinimum(evalClearance, 0, 1, 1e-12 / length);
    if (start <= inner.value && start <= end) return { at: 0, value: start };
    if (end <= inner.value) return { at: 1, value: end };
    return inner;
  }
  const edgeAList: number[] = [];
  const edgeBList: number[] = [];
  const edgeFlagsList: number[] = [];
  let offset: number = Infinity;
  const seen: Map<number, Set<number>> = new Map();
  const localOf: Map<number, number> = new Map();
  function localId(v: number): number {
    let id: number | undefined = localOf.get(v);
    if (id === undefined) {
      id = localOf.size;
      localOf.set(v, id);
    }
    return id;
  }
  const marginVertsList: number[] = [];
  const marginLocalsList: number[] = [];
  for (const v of margin.keys()) {
    marginVertsList.push(v);
    marginLocalsList.push(localId(v));
  }
  for (let i: number = 0; i < indices.length; ++i) {
    const a: number = indices[i]!;
    const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    const first: number = Math.min(a, b);
    const last: number = Math.max(a, b);
    const neighbours: Set<number> = seen.get(first) ?? new Set();
    if (neighbours.has(last)) continue;
    neighbours.add(last);
    seen.set(first, neighbours);
    const freeA: boolean = !margin.has(a);
    const freeB: boolean = !margin.has(b);
    if (!freeA && !freeB) continue;
    const p: IHumanLidPoint = points.get(a)!;
    const q: IHumanLidPoint = points.get(b)!;
    const gap: number = nearest(p.rest, q.rest, p.gap, q.gap, radius).value;
    offset = Math.min(offset, Math.max(0, gap));
    if (gap >= 0) {
      edgeAList.push(a);
      edgeBList.push(b);
      edgeFlagsList.push((freeA ? 1 : 0) | (freeB ? 2 : 0));
      localId(a);
      localId(b);
    }
  }
  const edgeCount: number = edgeAList.length;
  const edgeA: Int32Array = new Int32Array(edgeCount);
  const edgeB: Int32Array = new Int32Array(edgeCount);
  const edgeLocalA: Int32Array = new Int32Array(edgeCount);
  const edgeLocalB: Int32Array = new Int32Array(edgeCount);
  const edgeFlags: Uint8Array = new Uint8Array(edgeCount);
  for (let e: number = 0; e < edgeCount; ++e) {
    const a: number = edgeAList[e]!;
    const b: number = edgeBList[e]!;
    edgeA[e] = a;
    edgeB[e] = b;
    edgeLocalA[e] = localOf.get(a)!;
    edgeLocalB[e] = localOf.get(b)!;
    edgeFlags[e] = edgeFlagsList[e]!;
  }
  const marginVerts: Int32Array = new Int32Array(marginVertsList);
  const marginLocals: Int32Array = new Int32Array(marginLocalsList);
  const vertexCount: number = localOf.size;

  return (
    samples: ReadonlyMap<number, IHumanLidSample>,
    surface: IHumanGlobeRadius,
  ): void => {
    // A virtual sample cannot repair a penetrating endpoint pinned
    // to the closure curve. Reject that binding before solving for
    // the other end with arbitrarily small barycentric weight.
    // Scope the dense clearance cache to one projection. The radius
    // callback may itself project another sample on this surface.
    const gaps: (number | undefined)[] = new Array(vertexCount);
    function gap(v: number, lv: number): number {
      const known: number | undefined = gaps[lv];
      if (known !== undefined) return known;
      const point: AutoMovieVector3Tuple = samples.get(v)!.point;
      const px: number = point[0];
      const py: number = point[1];
      const pz: number = point[2];
      const value: number = Math.hypot(px, py, pz) - surface(px, py, pz);
      gaps[lv] = value;
      return value;
    }
    for (let m: number = 0; m < marginVerts.length; ++m)
      if (gap(marginVerts[m]!, marginLocals[m]!) < 0)
        throw new Error("A pinned posterior eyelid vertex entered the globe");
    const bound: IHumanGlobeRadiusBound | undefined = surface.bound;
    const globalMaxR: number = bound !== undefined ? bound.maxRadius : Infinity;
    for (let e: number = 0; e < edgeCount; ++e) {
      const a: number = edgeA[e]!;
      const b: number = edgeB[e]!;
      const la: number = edgeLocalA[e]!;
      const lb: number = edgeLocalB[e]!;
      const flags: number = edgeFlags[e]!;
      const freeA: boolean = (flags & 1) !== 0;
      const freeB: boolean = (flags & 2) !== 0;
      const p: AutoMovieVector3Tuple = samples.get(a)!.point;
      const q: AutoMovieVector3Tuple = samples.get(b)!.point;
      // The margin can move closer during closure. Its own clearance
      // limits the offset attainable by the free end of this edge.
      const target: number = Math.min(
        offset,
        freeA ? Infinity : gap(a, la),
        freeB ? Infinity : gap(b, lb),
      );
      if (bound !== undefined) {
        // Compare the nearest point on the chord to the largest
        // reachable globe radius. Retain Brent within one depth step.
        const dx: number = q[0] - p[0];
        const dy: number = q[1] - p[1];
        const dz: number = q[2] - p[2];
        const len2: number = dx * dx + dy * dy + dz * dz;
        let tMin: number = 0;
        if (len2 > 0) {
          const rawT: number = -(p[0] * dx + p[1] * dy + p[2] * dz) / len2;
          tMin = rawT <= 0 ? 0 : rawT >= 1 ? 1 : rawT;
        }
        const rMin: number = Math.hypot(
          p[0] + tMin * dx,
          p[1] + tMin * dy,
          p[2] + tMin * dz,
        );
        const safeTarget: number = target + 1e-12;
        if (rMin - globalMaxR >= safeTarget) continue;
        if (
          rMin -
            bound.maxAlongSegment(p[0], p[1], p[2], q[0], q[1], q[2]) >=
          safeTarget
        )
          continue;
      }
      let previous: number = -Infinity;
      for (;;) {
        const minimum: AutoMovieGeometryMath.IBracketedMinimumResult =
          nearest(p, q, gap(a, la), gap(b, lb), surface);
        if (minimum.value >= target || minimum.value <= previous) break;
        previous = minimum.value;
        const t: number = minimum.at;
        const u: number = 1 - t;
        const x: number = u * p[0] + t * q[0];
        const y: number = u * p[1] + t * q[1];
        const z: number = u * p[2] + t * q[2];
        const mass: number = (freeA ? u * u : 0) + (freeB ? t * t : 0);
        const distance: number = Math.hypot(x, y, z);
        if (mass === 0 || distance === 0) break;
        const scale: number = (target - minimum.value) / (distance * mass);
        if (freeA) {
          gaps[la] = undefined;
          p[0] += x * u * scale;
          p[1] += y * u * scale;
          p[2] += z * u * scale;
        }
        if (freeB) {
          gaps[lb] = undefined;
          q[0] += x * t * scale;
          q[1] += y * t * scale;
          q[2] += z * t * scale;
        }
      }
    }
  };
}

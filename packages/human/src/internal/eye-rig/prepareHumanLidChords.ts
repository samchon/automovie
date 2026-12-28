import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanGlobeRadius } from "./IHumanGlobeRadius";
import type { IHumanGlobeRadiusBound } from "./IHumanGlobeRadiusBound";
import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidSample } from "./IHumanLidSample";

/**
 * Bind virtual collision samples along the lining's edges.
 *
 * The shortest radius of the chord and the least clearance from a nonspherical globe can
 * occur at different parameters. Minimize clearance along the chord by Brent's method
 * (1973, chapter 5). At a penetration, distribute the displacement back to the two
 * endpoints by barycentric weight divided by the sum of squared free weights, as PhysX and
 * PositionBasedDynamics do. The posterior margin is pinned. Re-evaluate the minimum after
 * each projection since its location can move.
 *
 * Derived contact offset (PhysX, Advanced Collision Detection, shape
 * offsets): the least clearance over the closed edges at rest.
 * This leaves the thinnest available film between a chord and the globe,
 * including when the adjacent triangle extends inward past that chord.
 * If a coarse rest mesh already pierces the globe, it supports no positive
 * offset. Its intersecting chords cannot supply a seated contact target.
 *
 * @reference [PositionBasedDynamics](https://github.com/InteractiveComputerGraphics/PositionBasedDynamics):
 * the correction shared by weight
 * @reference [three.js](https://github.com/mrdoob/three.js): the parameter held within
 * a segment
 * @param points Material samples around the globe.
 * @param indices Lining triangles in skin vertex indices.
 * @param margin Posterior vertices subject to the blink constraint.
 * @param radius Globe radius at rest.
 * @param pierced Takes each pinned vertex that a pose leaves inside the globe.
 *   The lining behind it stays where the pose puts it.
 * @returns The projection of a posed lining, in place.
 */
export function prepareHumanLidChords(
  points: ReadonlyMap<number, IHumanLidPoint>,
  indices: readonly number[],
  margin: ReadonlySet<number>,
  radius: IHumanGlobeRadius,
  pierced?: Set<number>,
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
    const length: number = AutoMovieGeometryMath.hypot(
      p[0] - q[0],
      p[1] - q[1],
      p[2] - q[2],
    );
    if (length === 0) return { at: 0, value: start };
    function evalClearance(t: number): number {
      const u: number = 1 - t;
      const x: number = u * p[0] + t * q[0];
      const y: number = u * p[1] + t * q[1];
      const z: number = u * p[2] + t * q[2];
      return AutoMovieGeometryMath.hypot(x, y, z) - surface(x, y, z);
    }
    const inner: AutoMovieGeometryMath.IBracketedMinimumResult =
      AutoMovieGeometryMath.bracketedMinimum(
        evalClearance,
        0,
        1,
        PLACE / length,
      );
    if (start <= inner.value && start <= end) return { at: 0, value: start };
    if (end <= inner.value) return { at: 1, value: end };
    return inner;
  }
  // Whether every point of a chord keeps `floor` clearance. Compare its
  // nearest point with the largest radius facing it, and bisect while a
  // sampled midpoint does not refute the bound.
  function clears(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    floor: number,
    surface: IHumanGlobeRadius,
    bound: IHumanGlobeRadiusBound,
  ): boolean {
    const dx: number = bx - ax;
    const dy: number = by - ay;
    const dz: number = bz - az;
    const len2: number = dx * dx + dy * dy + dz * dz;
    let t: number = 0;
    if (len2 > 0) {
      const raw: number = -(ax * dx + ay * dy + az * dz) / len2;
      t = raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
    }
    const nearestR: number = AutoMovieGeometryMath.hypot(
      ax + t * dx,
      ay + t * dy,
      az + t * dz,
    );
    if (nearestR - bound.maxRadius >= floor) return true;
    if (nearestR - bound.maxAlongSegment(ax, ay, az, bx, by, bz) >= floor)
      return true;
    // Stop bisecting once the sub-segment is shorter than `nearest()`'s own
    // minimization tolerance (`PLACE`) and let Brent's method resolve it.
    if (len2 <= PLACE * PLACE) return false;
    const x: number = 0.5 * (ax + bx);
    const y: number = 0.5 * (ay + by);
    const z: number = 0.5 * (az + bz);
    if (
      (x === ax &&
      y === ay &&
      z === az) ||
      (x === bx &&
      y === by &&
      z === bz)
    )
      return false;
    if (AutoMovieGeometryMath.hypot(x, y, z) - surface(x, y, z) < floor)
      return false;
    return (
      clears(ax, ay, az, x, y, z, floor, surface, bound) &&
      clears(x, y, z, bx, by, bz, floor, surface, bound)
    );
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
  // The pinned margin takes the first local rows.
  for (const v of margin) localId(v);
  const restEdges: [a: number, b: number, freeA: boolean, freeB: boolean][] = [];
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
    restEdges.push([a, b, freeA, freeB]);
    // An edge is never clearer than its ends. A chord certified above this
    // value changes neither the least clearance nor its own admission.
    offset = Math.min(
      offset,
      Math.max(0, Math.min(points.get(a)!.gap, points.get(b)!.gap)),
    );
  }
  for (const [a, b, freeA, freeB] of restEdges) {
    const p: IHumanLidPoint = points.get(a)!;
    const q: IHumanLidPoint = points.get(b)!;
    const floor: number = offset - DEPTH;
    if (
      radius.bound === undefined ||
      p.gap < floor ||
      q.gap < floor ||
      !clears(
        p.rest[0],
        p.rest[1],
        p.rest[2],
        q.rest[0],
        q.rest[1],
        q.rest[2],
        floor,
        radius,
        radius.bound,
      )
    ) {
      const gap: number = nearest(p.rest, q.rest, p.gap, q.gap, radius).value;
      offset = Math.min(offset, Math.max(0, gap));
      if (gap < 0) continue;
    }
    edgeAList.push(a);
    edgeBList.push(b);
    edgeFlagsList.push((freeA ? 1 : 0) | (freeB ? 2 : 0));
    localId(a);
    localId(b);
  }
  const edgeCount: number = edgeAList.length;
  const edgeLocalA: Int32Array = new Int32Array(edgeCount);
  const edgeLocalB: Int32Array = new Int32Array(edgeCount);
  const edgeFlags: Uint8Array = new Uint8Array(edgeCount);
  for (let e: number = 0; e < edgeCount; ++e) {
    edgeLocalA[e] = localOf.get(edgeAList[e]!)!;
    edgeLocalB[e] = localOf.get(edgeBList[e]!)!;
    edgeFlags[e] = edgeFlagsList[e]!;
  }
  const locals: readonly number[] = [...localOf.keys()];
  const marginCount: number = margin.size;
  const vertexCount: number = locals.length;

  return (
    samples: ReadonlyMap<number, IHumanLidSample>,
    surface: IHumanGlobeRadius,
  ): void => {
    // Scope the dense clearance cache to one projection. The radius
    // callback may itself project another sample on this surface.
    const gaps: (number | undefined)[] = new Array(vertexCount);
    const places: readonly AutoMovieVector3Tuple[] = locals.map(
      (v: number): AutoMovieVector3Tuple => samples.get(v)!.point,
    );
    function gap(lv: number): number {
      const known: number | undefined = gaps[lv];
      if (known !== undefined) return known;
      const point: AutoMovieVector3Tuple = places[lv]!;
      const px: number = point[0];
      const py: number = point[1];
      const pz: number = point[2];
      const value: number = AutoMovieGeometryMath.hypot(px, py, pz) -
        surface(px, py, pz);
      gaps[lv] = value;
      return value;
    }
    if (pierced)
      for (let m: number = 0; m < marginCount; ++m)
        if (gap(m) < 0) pierced.add(locals[m]!);
    const bound: IHumanGlobeRadiusBound | undefined = surface.bound;
    for (let e: number = 0; e < edgeCount; ++e) {
      const la: number = edgeLocalA[e]!;
      const lb: number = edgeLocalB[e]!;
      const flags: number = edgeFlags[e]!;
      const freeA: boolean = (flags & 1) !== 0;
      const freeB: boolean = (flags & 2) !== 0;
      const p: AutoMovieVector3Tuple = places[la]!;
      const q: AutoMovieVector3Tuple = places[lb]!;
      // The margin can move closer during closure. Its own clearance
      // limits the offset attainable by the free end of this edge.
      const target: number = Math.min(
        offset,
        freeA ? Infinity : gap(la),
        freeB ? Infinity : gap(lb),
      );
      // A chord cannot leave the globe while its pinned end lies inside.
      // Its free end would take an arbitrarily long way for a small weight.
      if (target < 0) continue;
      // A chord that meets the target needs no projection. Minimize the others.
      const floor: number = target - DEPTH;
      if (
        bound !== undefined &&
        gap(la) >= floor &&
        gap(lb) >= floor &&
        clears(p[0], p[1], p[2], q[0], q[1], q[2], floor, surface, bound)
      )
        continue;
      let previous: number = -Infinity;
      for (;;) {
        const minimum: AutoMovieGeometryMath.IBracketedMinimumResult =
          nearest(p, q, gap(la), gap(lb), surface);
        if (minimum.value >= floor || minimum.value - previous < DEPTH) break;
        previous = minimum.value;
        const t: number = minimum.at;
        const u: number = 1 - t;
        const x: number = u * p[0] + t * q[0];
        const y: number = u * p[1] + t * q[1];
        const z: number = u * p[2] + t * q[2];
        const mass: number = (freeA ? u * u : 0) + (freeB ? t * t : 0);
        const distance: number = AutoMovieGeometryMath.hypot(x, y, z);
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
/**
 * Metres to which a chord meets its clearance: a micrometre (0.001 mm), a
 * hundredth of `HUMAN_SKIN_ACCURACY` (0.1 mm) and below the tightest newborn
 * resting film clearance (1.7 µm) while avoiding nanometre-scale solver loops.
 */
const DEPTH: number = 1e-6;

/**
 * Metres to which the nearest place of a chord is found. Beside it the clearance grows by the square of the way over the diameter of
 * the globe, so on 11 mm (`sqrt(2 * 0.011 * 1e-6) = 1.48e-4 m`) this is the way over which it grows by `DEPTH`.
 */
const PLACE: number = 1.5e-4;

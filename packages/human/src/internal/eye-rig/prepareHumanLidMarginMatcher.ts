import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
} from "@automovie/interface";

import { HUMAN_LID_OWNERS } from "./HUMAN_LID_OWNERS";
import { HUMAN_LID_RING } from "./HUMAN_LID_RING";
import type { IHumanLidPoint } from "./IHumanLidPoint";

/**
 * Compile one eye's lid-margin partner table once from its rest chart and triangle order.
 *
 * The partner triangles, barycentric weights, lid-side flags and front-edge release
 * weights depend only on the rest chart (`coordinates`, `owners`), the triangle order
 * and which vertices belong to the eye's outer lid skin. Compiling them once per eye
 * lets every pose-space key evaluate the blink meeting shifts without repeating the
 * triangle search while preserving exact tie order and floating-point arithmetic.
 *
 * @param mesh Rest skin and material charts.
 * @param triangles Triangles round the eyes, as vertex indices.
 * @param members Vertices of this eye's outer lid skin (only membership is read).
 * @returns Evaluator of margin meeting shifts for any posed samples of those vertices.
 */
export function prepareHumanLidMarginMatcher(
  mesh: Pick<IAutoMovieConstructionRealization.IMesh, "coordinates" | "owners">,
  triangles: readonly number[],
  members: ReadonlyMap<number, unknown> | ReadonlySet<number>,
): IMarginMatcher {
  const { clamp, cos, hypot }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  const { coordinates, owners }: typeof mesh = mesh;
  const front: number = 2 * Math.PI * HUMAN_LID_RING.front;
  const lidOwner: Uint8Array = Uint8Array.from(
    owners,
    (name: string): number => (HUMAN_LID_OWNERS.has(name) ? 1 : 0),
  );
  const own = (v: number): boolean =>
    members.has(v) && lidOwner[coordinates[3 * v]!] === 1;
  const across = (v: number): number => coordinates[3 * v + 2]! / front;

  const nearTriVerts: number[] = [];
  const nearFirst: number[] = [];
  const nearWay1: number[] = [];
  const nearWay2: number[] = [];
  const nearH0: number[] = [];
  const nearH1: number[] = [];
  const nearH2: number[] = [];
  const nearReach: number[] = [];
  const moved: Set<number> = new Set();

  for (let t: number = 0; t < triangles.length; t += 3) {
    const t0: number = triangles[t]!;
    const t1: number = triangles[t + 1]!;
    const t2: number = triangles[t + 2]!;
    if (
      !own(t0) ||
      !own(t1) ||
      !own(t2) ||
      coordinates[3 * t0 + 2]! >= Math.PI ||
      coordinates[3 * t1 + 2]! >= Math.PI ||
      coordinates[3 * t2 + 2]! >= Math.PI
    )
      continue;
    const ac0: number = across(t0);
    const ac1: number = across(t1);
    const ac2: number = across(t2);
    if (ac0 >= RELEASE && ac1 >= RELEASE && ac2 >= RELEASE) continue;
    // Where the chart breaks, a triangle can span much of the ring and would be near to all.
    const s0: number = share(coordinates[3 * t0 + 1]!, cos);
    const s1: number = share(coordinates[3 * t1 + 1]!, cos);
    const s2: number = share(coordinates[3 * t2 + 1]!, cos);
    if (Math.max(s0, s1, s2) - Math.min(s0, s1, s2) >= BROKEN) continue;
    // The ring is closed, so the corners count from the first one by the shorter way.
    const first: number = coordinates[3 * t0 + 1]!;
    const w1: number = turn(coordinates[3 * t1 + 1]! - first);
    const w2: number = turn(coordinates[3 * t2 + 1]! - first);
    nearTriVerts.push(t0, t1, t2);
    nearFirst.push(first);
    nearWay1.push(w1);
    nearWay2.push(w2);
    nearH0.push(WIDTH * ac0);
    nearH1.push(WIDTH * ac1);
    nearH2.push(WIDTH * ac2);
    nearReach.push(Math.max(0, Math.abs(w1), Math.abs(w2)));
    if (ac0 < RELEASE) moved.add(t0);
    if (ac1 < RELEASE) moved.add(t1);
    if (ac2 < RELEASE) moved.add(t2);
  }

  const nearCount: number = nearFirst.length;
  const movedCount: number = moved.size;
  const movedVerts: Int32Array = new Int32Array(movedCount);
  const partnerVerts: Int32Array = new Int32Array(3 * movedCount);
  const partnerShares: Float64Array = new Float64Array(3 * movedCount);
  const isUpper: Uint8Array = new Uint8Array(movedCount);
  const weights: Float64Array = new Float64Array(movedCount);

  // Bucket near triangles by their covered station slots around the closed lid ring
  // (preserving ascending triangle index `n` inside every bucket). Interior hits are
  // guaranteed to lie in the mirrored station's own bucket; fallback edge searches
  // expand outward by ring distance and break ties by smallest `n`.
  const stationCount: number = HUMAN_LID_RING.stations;
  const buckets: number[][] = Array.from({ length: stationCount }, () => []);
  for (let n: number = 0; n < nearCount; ++n) {
    const first: number = nearFirst[n]!;
    const w1: number = nearWay1[n]!;
    const w2: number = nearWay2[n]!;
    const minS: number = first + Math.min(0, w1, w2);
    const maxS: number = first + Math.max(0, w1, w2);
    const lo: number = Math.floor(minS - 1e-9);
    const hi: number = Math.floor(maxS + 1e-9);
    const span: number = Math.min(stationCount - 1, hi - lo);
    for (let s: number = 0; s <= span; ++s) {
      const slot: number = (((lo + s) % stationCount) + stationCount) % stationCount;
      buckets[slot]!.push(n);
    }
  }
  const visited: Uint32Array = new Uint32Array(nearCount);
  let visitStamp: number = 0;
  const maxRing: number = Math.floor(stationCount / 2);

  let idx: number = 0;
  for (const v of moved) {
    const station: number = coordinates[3 * v + 1]!;
    // Both corners lie halfway between two stations.
    const mirror: number = stationCount - 1 - station;
    const goal: number = WIDTH * across(v);
    let least: number = Infinity;
    let bestTri: number = 0;
    let bestU: number = 1;
    let bestV: number = 0;
    let bestW: number = 0;
    if (visitStamp === 0xffffffff) {
      visited.fill(0);
      visitStamp = 0;
    }
    ++visitStamp;

    const testTriangle = (n: number): boolean => {
      if (visited[n] === visitStamp) return false;
      visited[n] = visitStamp;
      const from: number = turn(nearFirst[n]! - mirror);
      if (Math.abs(from) - nearReach[n]! > least) return false;
      const ax: number = from;
      const ay: number = nearH0[n]!;
      const bx: number = from + nearWay1[n]!;
      const by: number = nearH1[n]!;
      const cx: number = from + nearWay2[n]!;
      const cy: number = nearH2[n]!;
      const area: number = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (area !== 0) {
        const u: number = (bx * (cy - goal) - (by - goal) * cx) / area;
        const w: number = (cx * (ay - goal) - (cy - goal) * ax) / area;
        if (u >= 0 && w >= 0 && u + w <= 1) {
          // Exact interior hit (distance = 0); buckets hold triangles in ascending `n`.
          if (0 < least || (0 === least && n < bestTri)) {
            least = 0;
            bestTri = n;
            bestU = u;
            bestV = w;
            bestW = 1 - u - w;
          }
          return true;
        }
      }
      // Closest point on the three edges in exact order k = 0 (a->b), 1 (b->c), 2 (c->a).
      let triBestDist: number = Infinity;
      let sA: number = 1;
      let sB: number = 0;
      let sC: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const fx: number = k === 0 ? ax : k === 1 ? bx : cx;
        const fy: number = k === 0 ? ay : k === 1 ? by : cy;
        const tx: number = k === 0 ? bx : k === 1 ? cx : ax;
        const ty: number = k === 0 ? by : k === 1 ? cy : ay;
        const ex: number = tx - fx;
        const ey: number = ty - fy;
        const size: number = ex * ex + ey * ey;
        const along: number = size === 0
          ? 0
          : clamp((-fx * ex + (goal - fy) * ey) / size, 0, 1);
        const dist: number = hypot(fx + along * ex, fy + along * ey - goal);
        if (dist >= triBestDist) continue;
        triBestDist = dist;
        if (k === 0) {
          sA = 1 - along;
          sB = along;
          sC = 0;
        } else if (k === 1) {
          sA = 0;
          sB = 1 - along;
          sC = along;
        } else {
          sA = along;
          sB = 0;
          sC = 1 - along;
        }
      }
      if (triBestDist > least || (triBestDist === least && n >= bestTri))
        return false;
      least = triBestDist;
      bestTri = n;
      bestU = sA;
      bestV = sB;
      bestW = sC;
      return false;
    };

    const centerSlot: number =
      (((Math.floor(mirror) % stationCount) + stationCount) % stationCount);
    const centerBucket: readonly number[] = buckets[centerSlot]!;
    let hitInterior: boolean = false;
    for (let bi: number = 0; bi < centerBucket.length; ++bi) {
      if (testTriangle(centerBucket[bi]!)) {
        hitInterior = true;
        break;
      }
    }
    if (!hitInterior) {
      for (let d: number = 1; d <= maxRing; ++d) {
        if (d - 1 - 1e-9 > least) break;
        const plusBucket: readonly number[] =
          buckets[(centerSlot + d) % stationCount]!;
        for (let bi: number = 0; bi < plusBucket.length; ++bi)
          testTriangle(plusBucket[bi]!);
        const minusSlot: number =
          (centerSlot - d + stationCount) % stationCount;
        if (minusSlot !== (centerSlot + d) % stationCount) {
          const minusBucket: readonly number[] = buckets[minusSlot]!;
          for (let bi: number = 0; bi < minusBucket.length; ++bi)
            testTriangle(minusBucket[bi]!);
        }
      }
    }
    movedVerts[idx] = v;
    const base: number = 3 * idx;
    const tBase: number = 3 * bestTri;
    partnerVerts[base] = nearTriVerts[tBase]!;
    partnerVerts[base + 1] = nearTriVerts[tBase + 1]!;
    partnerVerts[base + 2] = nearTriVerts[tBase + 2]!;
    partnerShares[base] = bestU;
    partnerShares[base + 1] = bestV;
    partnerShares[base + 2] = bestW;
    isUpper[idx] =
      station > HUMAN_LID_RING.stations / 2 - 0.5 &&
      station < HUMAN_LID_RING.stations - 0.5
        ? 1
        : 0;
    const held: number = clamp((RELEASE - across(v)) / (RELEASE - 1), 0, 1);
    weights[idx] = AutoMovieGeometryUnitStepOperations.smoothstep(held);
    ++idx;
  }

  return Object.assign(apply, {
    moved,
    sources: new Set([...moved, ...partnerVerts]),
  });

  function apply(
    points: ReadonlyMap<number, IHumanLidPoint>,
    closed: ReadonlyMap<number, AutoMovieVector3Tuple>,
    radius: (x: number, y: number, z: number) => number,
    blink: number,
  ): Map<number, AutoMovieVector3Tuple> {
    const result: Map<number, AutoMovieVector3Tuple> = new Map();
    for (let i: number = 0; i < movedCount; ++i) {
      const v: number = movedVerts[i]!;
      const base: number = 3 * i;
      const p0: IHumanLidPoint = points.get(partnerVerts[base]!)!;
      const p1: IHumanLidPoint = points.get(partnerVerts[base + 1]!)!;
      const p2: IHumanLidPoint = points.get(partnerVerts[base + 2]!)!;
      const s0: number = partnerShares[base]!;
      const s1: number = partnerShares[base + 1]!;
      const s2: number = partnerShares[base + 2]!;
      const { rest, gap }: IHumanLidPoint = points.get(v)!;
      const way: number = isUpper[i] === 1 ? blink : 1 - blink;
      const mix0: number = (0 +
        s0 * p0.rest[0] +
        s1 * p1.rest[0]) +
        s2 * p2.rest[0];
      const mix1: number = (0 +
        s0 * p0.rest[1] +
        s1 * p1.rest[1]) +
        s2 * p2.rest[1];
      const mix2: number = (0 +
        s0 * p0.rest[2] +
        s1 * p1.rest[2]) +
        s2 * p2.rest[2];
      const met0: number = rest[0] + way * (mix0 - rest[0]);
      const met1: number = rest[1] + way * (mix1 - rest[1]);
      const met2: number = rest[2] + way * (mix2 - rest[2]);
      const size: number = hypot(met0, met1, met2);
      const mixGap: number = (0 + s0 * p0.gap + s1 * p1.gap) + s2 * p2.gap;
      const scale: number = (radius(met0 / size, met1 / size, met2 / size) +
        (gap +
        mixGap) / 2) /
        size;
      const weight: number = weights[i]!;
      const closedV: AutoMovieVector3Tuple = closed.get(v)!;
      result.set(v, [
        weight * (scale * met0 - closedV[0]),
        weight * (scale * met1 - closedV[1]),
        weight * (scale * met2 - closedV[2]),
      ]);
    }
    return result;
  }
}

interface IMarginMatcher {
  /** Only these closed points enter a margin correction. */
  readonly moved: ReadonlySet<number>;
  /** Rest points consumed by the moving row and its partner triangle. */
  readonly sources: ReadonlySet<number>;
  (
    points: ReadonlyMap<number, IHumanLidPoint>,
    closed: ReadonlyMap<number, AutoMovieVector3Tuple>,
    radius: (x: number, y: number, z: number) => number,
    blink: number,
  ): Map<number, AutoMovieVector3Tuple>;
}

/** Width of a margin on the chart, in stations of the ring: a lid is some twenty stations long and ten times as long as its margin is wide. */
const WIDTH: number = 2;

/** From here on, in widths of the margin from the back edge, the skin is free of the margin. ESTIMATE: below the fold of the upper lid. */
const RELEASE: number = 2.5;

/** Share of the lid's length that no triangle spans. */
const BROKEN: number = 0.1;

/** Share of the lid's length at a station, from the inner corner. */
function share(station: number, cos: (radians: number) => number): number {
  return (1 + cos(2 * Math.PI * (station + 0.5) / HUMAN_LID_RING.stations)) / 2;
}

/** The shorter way round the ring, in stations. */
function turn(way: number): number {
  return way -
    HUMAN_LID_RING.stations * Math.round(way / HUMAN_LID_RING.stations);
}

import type { IAutoMovieGarmentWearer } from "@automovie/interface";

interface IPoint2 {
  readonly x: number;
  readonly z: number;
}

interface IHullLoop {
  readonly loop: readonly IPoint2[];
  readonly hull: readonly IPoint2[];
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/**
 * Measure a posed skin triangle's local concavity depth `d_cleft >= 0` along
 * its outward normal against the 2D convex hull (taut-membrane envelope) of
 * the wearer's own closed horizontal body contour at that height.
 *
 * Convex, flat, and open surfaces identically yield `0`, keeping the declared
 * standoff slab unchanged everywhere outside genuine anatomical valleys
 * (intermammary cleft, gluteal cleft, inguinal crease). Tracing only the single
 * connected closed contour containing the face prevents bridging across arms or
 * across the inter-thigh gap below the crotch.
 */
export function prepareWearerCleftDepth(
  skin: ArrayLike<number>,
  indices: ArrayLike<number>,
  joints: IAutoMovieGarmentWearer["joints"],
): (face: readonly number[]) => number {
  const binSize: number = 0.01;
  const hipL = joints.leftUpperLeg;
  const hipR = joints.rightUpperLeg;
  const shL = joints.leftUpperArm;
  const shR = joints.rightUpperArm;
  const hasTorsoBand: boolean =
    hipL !== undefined && hipR !== undefined && shL !== undefined && shR !== undefined;
  const hipY: number = hasTorsoBand ? 0.5 * (hipL!.y + hipR!.y) : -Infinity;
  const shY: number = hasTorsoBand ? 0.5 * (shL!.y + shR!.y) : Infinity;
  const bandMinY: number = hasTorsoBand ? hipY - 0.3 : -Infinity;
  const bandMaxY: number = hasTorsoBand ? shY + 0.05 : Infinity;

  // Bucket posed skin triangles by 1 cm vertical slabs once per coverage call.
  const bins: Map<number, number[]> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const y0: number = skin[3 * indices[i]! + 1]!;
    const y1: number = skin[3 * indices[i + 1]! + 1]!;
    const y2: number = skin[3 * indices[i + 2]! + 1]!;
    const lo: number = Math.min(y0, y1, y2);
    const hi: number = Math.max(y0, y1, y2);
    if (hi < bandMinY || lo > bandMaxY || lo === hi) continue;
    const b0: number = Math.floor(lo / binSize);
    const b1: number = Math.floor(hi / binSize);
    for (let b: number = b0; b <= b1; ++b) {
      let list: number[] | undefined = bins.get(b);
      if (list === undefined) {
        list = [];
        bins.set(b, list);
      }
      list.push(i);
    }
  }

  // Per-call local slice cache keyed by 1 mm height integer (no module state).
  const slices: Map<number, readonly IHullLoop[]> = new Map();

  function sliceAt(yKey: number): readonly IHullLoop[] {
    const cached: readonly IHullLoop[] | undefined = slices.get(yKey);
    if (cached !== undefined) return cached;
    const y: number = yKey / 1000;
    const tris: number[] | undefined = bins.get(Math.floor(y / binSize));
    if (tris === undefined || tris.length < 3) {
      slices.set(yKey, []);
      return [];
    }

    // Collect undirected cut segments keyed by 0.01 mm welded XZ coordinates.
    const pointOfKey: Map<string, IPoint2> = new Map();
    const adj: Map<string, string[]> = new Map();
    const keyOf = (x: number, z: number): string =>
      `${Math.round(x * 1e5)},${Math.round(z * 1e5)}`;

    for (let t: number = 0; t < tris.length; ++t) {
      const base: number = tris[t]!;
      const i0: number = 3 * indices[base]!;
      const i1: number = 3 * indices[base + 1]!;
      const i2: number = 3 * indices[base + 2]!;
      const y0: number = skin[i0 + 1]!;
      const y1: number = skin[i1 + 1]!;
      const y2: number = skin[i2 + 1]!;
      const a0: boolean = y0 >= y;
      const a1: boolean = y1 >= y;
      const a2: boolean = y2 >= y;
      const above: number = (a0 ? 1 : 0) + (a1 ? 1 : 0) + (a2 ? 1 : 0);
      if (above === 0 || above === 3) continue;

      let solo: number;
      let pairA: number;
      let pairB: number;
      if ((a0 && above === 1) || (!a0 && above === 2)) {
        solo = i0;
        pairA = i1;
        pairB = i2;
      } else if ((a1 && above === 1) || (!a1 && above === 2)) {
        solo = i1;
        pairA = i2;
        pairB = i0;
      } else {
        solo = i2;
        pairA = i0;
        pairB = i1;
      }
      const ys: number = skin[solo + 1]!;
      const ya: number = skin[pairA + 1]!;
      const yb: number = skin[pairB + 1]!;
      const ta: number = (y - ys) / (ya - ys);
      const tb: number = (y - ys) / (yb - ys);
      const ax: number = skin[solo]! + ta * (skin[pairA]! - skin[solo]!);
      const az: number = skin[solo + 2]! + ta * (skin[pairA + 2]! - skin[solo + 2]!);
      const bx: number = skin[solo]! + tb * (skin[pairB]! - skin[solo]!);
      const bz: number = skin[solo + 2]! + tb * (skin[pairB + 2]! - skin[solo + 2]!);
      const ka: string = keyOf(ax, az);
      const kb: string = keyOf(bx, bz);
      if (ka === kb) continue;
      if (!pointOfKey.has(ka)) pointOfKey.set(ka, { x: ax, z: az });
      if (!pointOfKey.has(kb)) pointOfKey.set(kb, { x: bx, z: bz });
      let la: string[] | undefined = adj.get(ka);
      if (la === undefined) {
        la = [];
        adj.set(ka, la);
      }
      if (!la.includes(kb)) la.push(kb);
      let lb: string[] | undefined = adj.get(kb);
      if (lb === undefined) {
        lb = [];
        adj.set(kb, lb);
      }
      if (!lb.includes(ka)) lb.push(ka);
    }

    // Walk strictly closed degree-2 cycles and compute each cycle's 2D convex hull.
    const visited: Set<string> = new Set();
    const loops: IHullLoop[] = [];
    for (const start of adj.keys()) {
      if (visited.has(start)) continue;
      const cycle: IPoint2[] = [];
      let prev: string | undefined;
      let curr: string | undefined = start;
      let closed: boolean = false;
      while (curr !== undefined) {
        if (visited.has(curr)) {
          if (curr === start && cycle.length >= 3) closed = true;
          break;
        }
        visited.add(curr);
        const neighbours: string[] | undefined = adj.get(curr);
        if (neighbours === undefined || neighbours.length !== 2) break;
        cycle.push(pointOfKey.get(curr)!);
        const next: string = neighbours[0] === prev ? neighbours[1]! : neighbours[0]!;
        prev = curr;
        curr = next;
      }
      if (!closed || cycle.length < 3) continue;
      const hull: IPoint2[] = convexHull2D(cycle);
      if (hull.length < 3) continue;
      let minX: number = Infinity;
      let maxX: number = -Infinity;
      let minZ: number = Infinity;
      let maxZ: number = -Infinity;
      for (const p of hull) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.z < minZ) minZ = p.z;
        if (p.z > maxZ) maxZ = p.z;
      }
      loops.push({ loop: cycle, hull, minX, maxX, minZ, maxZ });
    }
    slices.set(yKey, loops);
    return loops;
  }

  return function cleftDepth(face: readonly number[]): number {
    const cx: number = (face[0]! + face[3]! + face[6]!) / 3;
    const cy: number = (face[1]! + face[4]! + face[7]!) / 3;
    const cz: number = (face[2]! + face[5]! + face[8]!) / 3;
    const ux: number = face[3]! - face[0]!;
    const uy: number = face[4]! - face[1]!;
    const uz: number = face[5]! - face[2]!;
    const vx: number = face[6]! - face[0]!;
    const vy: number = face[7]! - face[1]!;
    const vz: number = face[8]! - face[2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const nLen: number = Math.hypot(nx, ny, nz);
    if (nLen <= 0) return 0;
    const uxN: number = nx / nLen;
    const uzN: number = nz / nLen;
    const nXZ: number = Math.hypot(uxN, uzN);
    if (nXZ < 1e-3) return 0;

    const loops: readonly IHullLoop[] = sliceAt(Math.round(cy * 1000));
    if (loops.length === 0) return 0;

    // Select the unique closed contour loop closest to this skin triangle
    // (isolates torso from arms and separates left/right thighs below crotch).
    let chosen: IHullLoop | undefined;
    let bestDist2: number = 0.008 * 0.008;
    for (const item of loops) {
      if (
        cx < item.minX - 0.008 ||
        cx > item.maxX + 0.008 ||
        cz < item.minZ - 0.008 ||
        cz > item.maxZ + 0.008
      )
        continue;
      const d2: number = minDistSqToLoop(cx, cz, item.loop);
      if (d2 < bestDist2) {
        bestDist2 = d2;
        chosen = item;
      }
    }
    if (chosen === undefined) return 0;

    // Shoot horizontal ray along outward normal (dx, dz) from centroid to exit
    // the CCW convex hull; convex/flat points lie on the hull and yield 0.
    const dx: number = uxN / nXZ;
    const dz: number = uzN / nXZ;
    const hull: readonly IPoint2[] = chosen.hull;
    let tExit: number = Infinity;
    for (let k: number = 0; k < hull.length; ++k) {
      const a: IPoint2 = hull[k]!;
      const b: IPoint2 = hull[(k + 1) % hull.length]!;
      // For CCW hull in (x, z), outward normal of edge a->b is (b.z - a.z, -(b.x - a.x)).
      const enx: number = b.z - a.z;
      const enz: number = -(b.x - a.x);
      const margin: number = (a.x - cx) * enx + (a.z - cz) * enz;
      if (margin <= 0) return 0;
      const denom: number = dx * enx + dz * enz;
      if (denom > 0) {
        const t: number = margin / denom;
        if (t < tExit) tExit = t;
      }
    }
    if (tExit <= 1e-4 || tExit === Infinity) return 0;
    return tExit / Math.max(nXZ, 0.5);
  };
}

function convexHull2D(points: readonly IPoint2[]): IPoint2[] {
  const sorted: IPoint2[] = points.slice().sort((a, b) => (a.x !== b.x ? a.x - b.x : a.z - b.z));
  const cross = (o: IPoint2, a: IPoint2, b: IPoint2): number =>
    (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x);
  const lower: IPoint2[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0)
      lower.pop();
    lower.push(p);
  }
  const upper: IPoint2[] = [];
  for (let i: number = sorted.length - 1; i >= 0; --i) {
    const p: IPoint2 = sorted[i]!;
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0)
      upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

function minDistSqToLoop(x: number, z: number, loop: readonly IPoint2[]): number {
  let best: number = Infinity;
  for (let k: number = 0; k < loop.length; ++k) {
    const a: IPoint2 = loop[k]!;
    const b: IPoint2 = loop[(k + 1) % loop.length]!;
    const ex: number = b.x - a.x;
    const ez: number = b.z - a.z;
    const len2: number = ex * ex + ez * ez;
    const t: number = len2 > 0 ? Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / len2)) : 0;
    const dx: number = a.x + t * ex - x;
    const dz: number = a.z + t * ez - z;
    const d2: number = dx * dx + dz * dz;
    if (d2 < best) best = d2;
  }
  return best;
}

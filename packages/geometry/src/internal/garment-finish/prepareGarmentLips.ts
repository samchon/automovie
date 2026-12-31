import {
  asinBinary64,
  hypotBinary64,
  writeSineCosine,
} from "../binary64/binary64Operations";
import type { IGarmentDrawing } from "./IGarmentDrawing";
import { garmentLineKey } from "./garmentLineKey";

const SIN_COS: Float64Array = new Float64Array(2);

/**
 * Give every free edge of a drawn cloth a round lip.
 *
 * The surface is the middle of all cloths that lie on each other. The lip runs from there to the
 * inner face of the plies that the edge's finish states, so it stays within half of their
 * thickness from the edge. The solved cloth keeps that much room.
 *
 * @param thickness Metres of one cloth.
 * @param tolerance Positive metres by which the flat faces of a lip may miss its round.
 * @returns The faces and flat coordinates with the lips, and a function that takes the
 *   points of the drawing and returns the positions of all vertices.
 * @throws RangeError when a free edge has no positive tolerance, as flat faces never reach a round.
 */
export function prepareGarmentLips(
  { surface: { points, count, indices: inner, flat }, stacks }: IGarmentDrawing,
  thickness: number,
  tolerance: number,
): { indices: number[]; uvs: number[]; particles: number[]; place: (
  xyz: Float64Array,
) => Float64Array
} {
  const faces: number[] = [...inner];
  const uvs: number[] = [...flat];
  // A free line belongs to one face, and keeps the cloth on its left.
  const lines: Map<string, [number, number] | null> = new Map();
  for (let i: number = 0; i < inner.length; ++i) {
    const a: number = inner[i]!;
    const b: number = inner[i % 3 === 2 ? i - 2 : i + 1]!;
    const key: string = garmentLineKey(points[a]!, points[b]!);
    lines.set(key, lines.has(key) ? null : [a, b]);
  }
  const free: [number, number][] = [];
  for (const line of lines.values()) if (line !== null) free.push(line);
  /** Radius of the round at a point, from the middle of its plies to their inner face. */
  const radius = (point: number): number => (stacks.get(point) ?? 1) * thickness / 4;
  let widest: number = 0;
  for (const [a, b] of free) {
    const ra: number = radius(points[a]!);
    const rb: number = radius(points[b]!);
    if (ra > widest) widest = ra;
    if (rb > widest) widest = rb;
  }
  if (widest > 0 && tolerance <= 0)
    throw new RangeError(`A round lip needs a positive tolerance, not ${tolerance} m`);
  // A chord over the angle a misses an arc of radius r by r (1 - cos(a / 2)) = 2 r sin²(a / 4).
  // The sine keeps the digits of a small tolerance, which one less a small share would lose.
  const turns: number = tolerance < widest
    ? Math.ceil(Math.PI / 4 / asinBinary64(Math.sqrt(tolerance / widest / 2)))
    : 1;
  const roundAngle: Float64Array = new Float64Array(turns);
  const roundOut: Float64Array = new Float64Array(turns);
  const roundDown: Float64Array = new Float64Array(turns);
  for (let i: number = 0; i < turns; ++i) {
    const angle: number = (i + 1) / turns * Math.PI;
    writeSineCosine(angle, SIN_COS, 0);
    roundAngle[i] = angle;
    roundOut[i] = SIN_COS[0]!;
    roundDown[i] = 1 - SIN_COS[1]!;
  }
  // In the flat chart the right of a free line leads out of its panel.
  const outward: Map<number, [number, number]> = new Map();
  for (const [a, b] of free) {
    const x: number = flat[2 * b + 1]! - flat[2 * a + 1]!;
    const y: number = flat[2 * a]! - flat[2 * b]!;
    const length: number = hypotBinary64(x, y);
    const inv: number = 1 / length;
    const ox: number = x * inv;
    const oy: number = y * inv;
    const sumA: [number, number] | undefined = outward.get(a);
    if (sumA) {
      sumA[0] += ox;
      sumA[1] += oy;
    } else outward.set(a, [ox, oy]);
    const sumB: [number, number] | undefined = outward.get(b);
    if (sumB) {
      sumB[0] += ox;
      sumB[1] += oy;
    } else outward.set(b, [ox, oy]);
  }
  // UVs follow each panel. Position and shading follow the sewn point.
  const particles: number[] = [...points];
  const lips: Map<number, number> = new Map();
  const charts: Map<number, number> = new Map();
  const copies: [number, number][] = [];
  const drawn: number = points.length;
  for (const [vertex, [x, y]] of outward) {
    const first: number = particles.length;
    charts.set(vertex, first);
    const point: number = points[vertex]!;
    const shared: number | undefined = lips.get(point);
    const start: number = shared === undefined
      ? count + lips.size * turns
      : particles[shared]!;
    if (shared === undefined) lips.set(point, first);
    else copies.push([shared, first]);
    const length: number = hypotBinary64(x, y);
    const ux: number = x / length;
    const uy: number = y / length;
    const r: number = radius(point);
    const fx: number = flat[2 * vertex]!;
    const fy: number = flat[2 * vertex + 1]!;
    for (let i: number = 0; i < turns; ++i) {
      particles.push(start + i);
      const arc: number = r * roundAngle[i]!;
      uvs.push(fx + arc * ux, fy + arc * uy);
    }
  }
  for (const [a, b] of free) {
    let left: number = a;
    let right: number = b;
    const from: number = charts.get(a)!;
    const to: number = charts.get(b)!;
    for (let i: number = 0; i < turns; ++i) {
      faces.push(right, left, from + i, right, from + i, to + i);
      left = from + i;
      right = to + i;
    }
  }

  // Precompute flat typed tables so per-frame place avoids rescanning interior faces and stacks.
  const drawnPoints: Int32Array = new Int32Array(drawn);
  for (let v: number = 0; v < drawn; ++v) drawnPoints[v] = 3 * points[v]!;
  const totalPositions: number = 3 * particles.length;
  const lipCount: number = lips.size;
  const lipOrder: Map<number, number> = new Map();
  const lipPoints: Int32Array = new Int32Array(lipCount);
  const lipFirst: Int32Array = new Int32Array(lipCount);
  const lipRadius: Float64Array = new Float64Array(lipCount);
  {
    let idx: number = 0;
    for (const [point, first] of lips) {
      lipOrder.set(point, 3 * idx);
      lipPoints[idx] = 3 * point;
      lipFirst[idx] = 3 * first;
      lipRadius[idx] = radius(point);
      ++idx;
    }
  }
  const lipFaceList: number[] = [];
  if (lipCount > 0) {
    for (let i: number = 0; i < inner.length; i += 3) {
      const pa: number = points[inner[i]!]!;
      const pb: number = points[inner[i + 1]!]!;
      const pc: number = points[inner[i + 2]!]!;
      const la: number = lipOrder.get(pa) ?? -1;
      const lb: number = lipOrder.get(pb) ?? -1;
      const lc: number = lipOrder.get(pc) ?? -1;
      if (la < 0 && lb < 0 && lc < 0) continue;
      lipFaceList.push(3 * pa, 3 * pb, 3 * pc, la, lb, lc);
    }
  }
  const lipFaces: Int32Array = Int32Array.from(lipFaceList);
  const freePairs: Int32Array = new Int32Array(4 * free.length);
  for (let i: number = 0; i < free.length; ++i) {
    const [a, b] = free[i]!;
    const pa: number = points[a]!;
    const pb: number = points[b]!;
    freePairs[4 * i] = 3 * pa;
    freePairs[4 * i + 1] = 3 * pb;
    freePairs[4 * i + 2] = lipOrder.get(pa)!;
    freePairs[4 * i + 3] = lipOrder.get(pb)!;
  }
  const copyPairs: Int32Array = new Int32Array(2 * copies.length);
  for (let i: number = 0; i < copies.length; ++i) {
    copyPairs[2 * i] = 3 * copies[i]![0];
    copyPairs[2 * i + 1] = 3 * copies[i]![1];
  }
  const copySpan: number = 3 * turns;

  return { indices: faces, uvs, particles, place: (xyz) => {
    const positions: Float64Array = new Float64Array(totalPositions);
    for (let v: number = 0; v < drawn; ++v) {
      const dst: number = 3 * v;
      const src: number = drawnPoints[v]!;
      positions[dst] = xyz[src]!;
      positions[dst + 1] = xyz[src + 1]!;
      positions[dst + 2] = xyz[src + 2]!;
    }

    if (lipCount === 0) return positions;
    const normals: Float64Array = new Float64Array(3 * lipCount);
    const tangents: Float64Array = new Float64Array(3 * lipCount);
    for (let i: number = 0; i < lipFaces.length; i += 6) {
      const a: number = lipFaces[i]!;
      const b: number = lipFaces[i + 1]!;
      const c: number = lipFaces[i + 2]!;
      const ux: number = xyz[b]! - xyz[a]!;
      const uy: number = xyz[b + 1]! - xyz[a + 1]!;
      const uz: number = xyz[b + 2]! - xyz[a + 2]!;
      const wx: number = xyz[c]! - xyz[a]!;
      const wy: number = xyz[c + 1]! - xyz[a + 1]!;
      const wz: number = xyz[c + 2]! - xyz[a + 2]!;
      const nx: number = uy * wz - uz * wy;
      const ny: number = uz * wx - ux * wz;
      const nz: number = ux * wy - uy * wx;
      const la: number = lipFaces[i + 3]!;
      if (la >= 0) {
        normals[la]! += nx;
        normals[la + 1]! += ny;
        normals[la + 2]! += nz;
      }
      const lb: number = lipFaces[i + 4]!;
      if (lb >= 0) {
        normals[lb]! += nx;
        normals[lb + 1]! += ny;
        normals[lb + 2]! += nz;
      }
      const lc: number = lipFaces[i + 5]!;
      if (lc >= 0) {
        normals[lc]! += nx;
        normals[lc + 1]! += ny;
        normals[lc + 2]! += nz;
      }
    }
    for (let i: number = 0; i < freePairs.length; i += 4) {
      const p: number = freePairs[i]!;
      const q: number = freePairs[i + 1]!;
      const lp: number = freePairs[i + 2]!;
      const lq: number = freePairs[i + 3]!;
      const dx: number = xyz[q]! - xyz[p]!;
      const dy: number = xyz[q + 1]! - xyz[p + 1]!;
      const dz: number = xyz[q + 2]! - xyz[p + 2]!;
      tangents[lp]! += dx;
      tangents[lp + 1]! += dy;
      tangents[lp + 2]! += dz;
      tangents[lq]! += dx;
      tangents[lq + 1]! += dy;
      tangents[lq + 2]! += dz;
    }
    for (let idx: number = 0; idx < lipCount; ++idx) {
      const p: number = lipPoints[idx]!;
      const first: number = lipFirst[idx]!;
      const r: number = lipRadius[idx]!;
      const lo: number = 3 * idx;
      const nLen: number = hypotBinary64(normals[lo]!, normals[lo + 1]!, normals[lo + 2]!);
      const nx: number = nLen > 0 ? normals[lo]! / nLen : 0;
      const ny: number = nLen > 0 ? normals[lo + 1]! / nLen : 0;
      const nz: number = nLen > 0 ? normals[lo + 2]! / nLen : 0;
      const tx: number = tangents[lo]!;
      const ty: number = tangents[lo + 1]!;
      const tz: number = tangents[lo + 2]!;
      const cx: number = ty * nz - tz * ny;
      const cy: number = tz * nx - tx * nz;
      const cz: number = tx * ny - ty * nx;
      const oLen: number = hypotBinary64(cx, cy, cz);
      const ox: number = oLen > 0 ? cx / oLen : 0;
      const oy: number = oLen > 0 ? cy / oLen : 0;
      const oz: number = oLen > 0 ? cz / oLen : 0;
      const px: number = xyz[p]!;
      const py: number = xyz[p + 1]!;
      const pz: number = xyz[p + 2]!;
      for (let i: number = 0; i < turns; ++i) {
        const dst: number = first + 3 * i;
        const outStep: number = roundOut[i]!;
        const downStep: number = roundDown[i]!;
        positions[dst] = px + r * (outStep * ox - downStep * nx);
        positions[dst + 1] = py + r * (outStep * oy - downStep * ny);
        positions[dst + 2] = pz + r * (outStep * oz - downStep * nz);
      }
    }
    for (let i: number = 0; i < copyPairs.length; i += 2) {
      const from: number = copyPairs[i]!;
      const to: number = copyPairs[i + 1]!;
      positions.copyWithin(to, from, from + copySpan);
    }
    return positions;
  } };
}

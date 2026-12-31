import { QUADRIC } from "./QUADRIC";

/**
 * Sum the planes of each vertex's faces, weighed by their areas, and the vertex's own
 * place. All are read from the first vertex, so that a mesh far from the origin keeps
 * its digits.
 */
export function fillQuadrics(
  positions: ArrayLike<number>,
  faces: ArrayLike<number>,
  count: number,
  origin?: readonly [number, number, number],
): Float64Array {
  const quadrics: Float64Array = new Float64Array(QUADRIC * count);
  if (count === 0) return quadrics;
  const p0x: number = origin?.[0] ?? positions[0]!;
  const p0y: number = origin?.[1] ?? positions[1]!;
  const p0z: number = origin?.[2] ?? positions[2]!;
  for (let i: number = 0; i < faces.length; i += 3) {
    const ia: number = faces[i]!;
    const ib: number = faces[i + 1]!;
    const ic: number = faces[i + 2]!;
    const a3: number = 3 * ia;
    const b3: number = 3 * ib;
    const c3: number = 3 * ic;
    const ax: number = positions[a3]! - p0x;
    const ay: number = positions[a3 + 1]! - p0y;
    const az: number = positions[a3 + 2]! - p0z;
    const bx: number = positions[b3]! - p0x;
    const by: number = positions[b3 + 1]! - p0y;
    const bz: number = positions[b3 + 2]! - p0z;
    const cx: number = positions[c3]! - p0x;
    const cy: number = positions[c3 + 1]! - p0y;
    const cz: number = positions[c3 + 2]! - p0z;
    let x: number = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    let y: number = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    let z: number = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const area: number = Math.sqrt(x * x + y * y + z * z);
    if (area === 0) continue;
    x /= area;
    y /= area;
    z /= area;
    const d: number = -(x * ax + y * ay + z * az);
    const t0: number = area * (x * x);
    const t1: number = area * (y * y);
    const t2: number = area * (z * z);
    const t3: number = area * (x * y);
    const t4: number = area * (x * z);
    const t5: number = area * (y * z);
    const t6: number = area * (x * d);
    const t7: number = area * (y * d);
    const t8: number = area * (z * d);
    const t9: number = area * (d * d);
    const oa: number = QUADRIC * ia;
    quadrics[oa]! += t0;
    quadrics[oa + 1]! += t1;
    quadrics[oa + 2]! += t2;
    quadrics[oa + 3]! += t3;
    quadrics[oa + 4]! += t4;
    quadrics[oa + 5]! += t5;
    quadrics[oa + 6]! += t6;
    quadrics[oa + 7]! += t7;
    quadrics[oa + 8]! += t8;
    quadrics[oa + 9]! += t9;
    quadrics[oa + 10]! += area;
    const ob: number = QUADRIC * ib;
    quadrics[ob]! += t0;
    quadrics[ob + 1]! += t1;
    quadrics[ob + 2]! += t2;
    quadrics[ob + 3]! += t3;
    quadrics[ob + 4]! += t4;
    quadrics[ob + 5]! += t5;
    quadrics[ob + 6]! += t6;
    quadrics[ob + 7]! += t7;
    quadrics[ob + 8]! += t8;
    quadrics[ob + 9]! += t9;
    quadrics[ob + 10]! += area;
    const oc: number = QUADRIC * ic;
    quadrics[oc]! += t0;
    quadrics[oc + 1]! += t1;
    quadrics[oc + 2]! += t2;
    quadrics[oc + 3]! += t3;
    quadrics[oc + 4]! += t4;
    quadrics[oc + 5]! += t5;
    quadrics[oc + 6]! += t6;
    quadrics[oc + 7]! += t7;
    quadrics[oc + 8]! += t8;
    quadrics[oc + 9]! += t9;
    quadrics[oc + 10]! += area;
  }
  for (let v: number = 0; v < count; ++v) {
    const o: number = QUADRIC * v;
    const w: number = REGULARITY * quadrics[o + 10]!;
    if (w === 0) continue;
    const v3: number = 3 * v;
    const x: number = positions[v3]! - p0x;
    const y: number = positions[v3 + 1]! - p0y;
    const z: number = positions[v3 + 2]! - p0z;
    quadrics[o]! += w;
    quadrics[o + 1]! += w;
    quadrics[o + 2]! += w;
    quadrics[o + 6]! -= w * x;
    quadrics[o + 7]! -= w * y;
    quadrics[o + 8]! -= w * z;
    quadrics[o + 9]! += w * (x * x + y * y + z * z);
    quadrics[o + 10]! += w;
  }
  return quadrics;
}

/** Weight of a vertex's own place beside its planes, enough to rank collapses inside a flat part. */
const REGULARITY: number = 1e-7;

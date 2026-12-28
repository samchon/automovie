import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import { closestPackedSegments } from "../segment-geometry/closestPackedSegments";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";

/**
 * Find the place on a flat face that lies closest to the triangles of a part, or null where none lies closer than a reach.
 *
 * Two triangles are closest at a corner of one of them or on an edge of each, or they cross on an edge
 * of one. So a pair is measured without dividing the face, and one descent of the part's hierarchy
 * passes by every box that lies farther from the face than the closest pair so far.
 *
 * @param corners Three corners of the face in the coordinates of the part.
 * @returns The place, the closest triangle and the distance between them.
 * @reference Ericson 2005, Real-Time Collision Detection, section 5.1.10: the closest points of two triangles
 */
export function reachLoftFace(
  { solid: { bounds, nodes, nodeSlabs, positions, triangles }, root }: Pick<ILoftComposition.IPart, "solid" | "root">,
  corners: readonly [Vector, Vector, Vector], reach: number,
): { readonly at: Vector; readonly triangle: number; readonly distance: number } | null {
  if (root === null) return null;
  const face: Float64Array = Float64Array.of(
    corners[0][0], corners[0][1], corners[0][2],
    corners[1][0], corners[1][1], corners[1][2],
    corners[2][0], corners[2][1], corners[2][2],
  );
  const low0: number = Math.min(face[0]!, face[3]!, face[6]!);
  const low1: number = Math.min(face[1]!, face[4]!, face[7]!);
  const low2: number = Math.min(face[2]!, face[5]!, face[8]!);
  const high0: number = Math.max(face[0]!, face[3]!, face[6]!);
  const high1: number = Math.max(face[1]!, face[4]!, face[7]!);
  const high2: number = Math.max(face[2]!, face[5]!, face[8]!);
  const normal: Vector = normalOf(face);
  const nx: number = normal[0];
  const ny: number = normal[1];
  const nz: number = normal[2];
  const absNx: number = Math.abs(nx);
  const absNy: number = Math.abs(ny);
  const absNz: number = Math.abs(nz);
  const level: number = heightOf(normal, face, 0);
  let least: number = reach * reach;
  let triangle: number = -1;
  let at: Vector = corners[0];

  /** Square of a distance that nothing in a box falls below. */
  const bound = (node: number): number => {
    const k: number = 6 * node;
    const fx0: number = bounds[k]!;
    const fy0: number = bounds[k + 1]!;
    const fz0: number = bounds[k + 2]!;
    const tx0: number = bounds[k + 3]!;
    const ty0: number = bounds[k + 4]!;
    const tz0: number = bounds[k + 5]!;
    const gx: number = fx0 > high0 ? fx0 - high0 : low0 > tx0 ? low0 - tx0 : 0;
    const gy: number = fy0 > high1 ? fy0 - high1 : low1 > ty0 ? low1 - ty0 : 0;
    const gz: number = fz0 > high2 ? fz0 - high2 : low2 > tz0 ? low2 - tz0 : 0;
    const square: number = gx * gx + gy * gy + gz * gz;
    const middle: number = -level +
      nx * (fx0 + tx0) * 0.5 +
      ny * (fy0 + ty0) * 0.5 +
      nz * (fz0 + tz0) * 0.5;
    const half: number =
      absNx * (tx0 - fx0) * 0.5 +
      absNy * (ty0 - fy0) * 0.5 +
      absNz * (tz0 - fz0) * 0.5;
    // The box may lie beside the plane of the face, and the face beside the slab that holds the skin in the box.
    let off: number = Math.abs(middle) - half;
    if (nodeSlabs) {
      const s: number = 5 * node;
      const sx: number = nodeSlabs[s]!;
      const sy: number = nodeSlabs[s + 1]!;
      const sz: number = nodeSlabs[s + 2]!;
      const p: number = sx * face[0]! + sy * face[1]! + sz * face[2]!;
      const q: number = sx * face[3]! + sy * face[4]! + sz * face[5]!;
      const r: number = sx * face[6]! + sy * face[7]! + sz * face[8]!;
      const pMax: number = p > q ? (p > r ? p : r) : (q > r ? q : r);
      const pMin: number = p < q ? (p < r ? p : r) : (q < r ? q : r);
      const loOff: number = nodeSlabs[s + 3]! - pMax;
      const hiOff: number = pMin - nodeSlabs[s + 4]!;
      if (loOff > off) off = loOff;
      if (hiOff > off) off = hiOff;
    }
    return off > 0 ? Math.max(square, off * off) : square;
  };
  const skin = new Float64Array(9);
  const shares = new Float64Array(3);
  /** Take a place on the face if it is closer. */
  const take = (square: number, k: number, place: () => Vector): void => {
    if (!(square < least)) return;
    least = square;
    triangle = k;
    at = place();
  };
  /** The place on the face that has the shares of its corners. */
  const mixed = (): Vector => {
    const a: number = shares[0]!;
    const b: number = shares[1]!;
    const c: number = shares[2]!;
    return [
      a * face[0]! + b * face[3]! + c * face[6]!, a * face[1]! + b * face[4]! + c * face[7]!, a * face[2]! + b * face[5]! + c * face[8]!,
    ];
  };
  const facing = (x: number, y: number, z: number, other: Float64Array): number => closestPointOnTriangle(
    x, y, z, other[0]!, other[1]!, other[2]!, other[3]!, other[4]!, other[5]!, other[6]!, other[7]!, other[8]!, shares,
  );
  const measure = (k: number): void => {
    const t0: number = 3 * triangles[3 * k]!;
    const t1: number = 3 * triangles[3 * k + 1]!;
    const t2: number = 3 * triangles[3 * k + 2]!;
    const ax0: number = positions[t0]!;
    const ay0: number = positions[t0 + 1]!;
    const az0: number = positions[t0 + 2]!;
    const bx0: number = positions[t1]!;
    const by0: number = positions[t1 + 1]!;
    const bz0: number = positions[t1 + 2]!;
    const cx0: number = positions[t2]!;
    const cy0: number = positions[t2 + 1]!;
    const cz0: number = positions[t2 + 2]!;
    // Per-triangle AABB lower bound skips distant leaf triangles before segment/face projections.
    const tMinX: number = ax0 < bx0 ? (ax0 < cx0 ? ax0 : cx0) : (bx0 < cx0 ? bx0 : cx0);
    const tMaxX: number = ax0 > bx0 ? (ax0 > cx0 ? ax0 : cx0) : (bx0 > cx0 ? bx0 : cx0);
    const gx: number = tMinX > high0 ? tMinX - high0 : low0 > tMaxX ? low0 - tMaxX : 0;
    const tMinY: number = ay0 < by0 ? (ay0 < cy0 ? ay0 : cy0) : (by0 < cy0 ? by0 : cy0);
    const tMaxY: number = ay0 > by0 ? (ay0 > cy0 ? ay0 : cy0) : (by0 > cy0 ? by0 : cy0);
    const gy: number = tMinY > high1 ? tMinY - high1 : low1 > tMaxY ? low1 - tMaxY : 0;
    const tMinZ: number = az0 < bz0 ? (az0 < cz0 ? az0 : cz0) : (bz0 < cz0 ? bz0 : cz0);
    const tMaxZ: number = az0 > bz0 ? (az0 > cz0 ? az0 : cz0) : (bz0 > cz0 ? bz0 : cz0);
    const gz: number = tMinZ > high2 ? tMinZ - high2 : low2 > tMaxZ ? low2 - tMaxZ : 0;
    if (gx * gx + gy * gy + gz * gz >= least) return;
    skin[0] = ax0;
    skin[1] = ay0;
    skin[2] = az0;
    skin[3] = bx0;
    skin[4] = by0;
    skin[5] = bz0;
    skin[6] = cx0;
    skin[7] = cy0;
    skin[8] = cz0;
    const across: Vector = normalOf(skin);
    const base: number = heightOf(across, skin, 0);
    for (let i: number = 0; i < 9; i += 3) {
      const next: number = i === 6 ? 0 : i + 3;
      for (let j: number = 0; j < 9; j += 3) take(
        closestPackedSegments(face, i, next, skin, j, j === 6 ? 0 : j + 3, shares), k, () => between(face, i, next, shares[0]!),
      );
      const fx: number = face[i]!;
      const fy: number = face[i + 1]!;
      const fz: number = face[i + 2]!;
      take(facing(fx, fy, fz, skin), k, () => [fx, fy, fz]);
      take(facing(skin[i]!, skin[i + 1]!, skin[i + 2]!, face), k, mixed);
      // Where an edge goes through the plane of the other triangle it may go through that triangle.
      const a: number = heightOf(across, face, i) - base;
      const b: number = heightOf(across, face, next) - base;
      if (a * b < 0) {
        const share: number = a / (a - b);
        const tx: number = fx + share * (face[next]! - fx);
        const ty: number = fy + share * (face[next + 1]! - fy);
        const tz: number = fz + share * (face[next + 2]! - fz);
        take(facing(tx, ty, tz, skin), k, () => [tx, ty, tz]);
      }
      const c: number = heightOf(normal, skin, i) - level;
      const d: number = heightOf(normal, skin, next) - level;
      if (c * d < 0) {
        const share: number = c / (c - d);
        take(
          facing(
            skin[i]! + share * (skin[next]! - skin[i]!),
            skin[i + 1]! + share * (skin[next + 1]! - skin[i + 1]!),
            skin[i + 2]! + share * (skin[next + 2]! - skin[i + 2]!),
            face,
          ),
          k,
          mixed,
        );
      }
    }
  };

  const nodeStack: Int32Array = new Int32Array(128);
  const distStack: Float64Array = new Float64Array(128);
  let top: number = 1;
  nodeStack[0] = root;
  distStack[0] = bound(root);
  while (top > 0) {
    --top;
    const node: number = nodeStack[top]!;
    const square: number = distStack[top]!;
    if (!(square < least)) continue;
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second < 0) {
      for (let k: number = first; k < first - second; ++k) measure(k);
      continue;
    }
    const one: number = bound(first);
    const two: number = bound(second);
    // The closer one last, so that it is looked at first.
    if (one < two) {
      if (two < least) {
        nodeStack[top] = second;
        distStack[top++] = two;
      }
      if (one < least) {
        nodeStack[top] = first;
        distStack[top++] = one;
      }
    } else {
      if (one < least) {
        nodeStack[top] = first;
        distStack[top++] = one;
      }
      if (two < least) {
        nodeStack[top] = second;
        distStack[top++] = two;
      }
    }
  }
  return triangle < 0 ? null : { at, triangle, distance: Math.sqrt(least) };
}

type Vector = readonly [number, number, number];

const heightOf = ([x, y, z]: Vector, from: Float64Array, i: number): number => x * from[i]! + y * from[i + 1]! + z * from[i + 2]!;

const between = (from: Float64Array, i: number, j: number, share: number): Vector => [
  from[i]! + share * (from[j]! - from[i]!),
  from[i + 1]! + share * (from[j + 1]! - from[i + 1]!),
  from[i + 2]! + share * (from[j + 2]! - from[i + 2]!),
];

/** Normal of a triangle with a length of one, or zero where it has no area. */
function normalOf(t: Float64Array): Vector {
  const [ux, uy, uz] = [t[3]! - t[0]!, t[4]! - t[1]!, t[5]! - t[2]!];
  const [vx, vy, vz] = [t[6]! - t[0]!, t[7]! - t[1]!, t[8]! - t[2]!];
  const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const size: number = Math.sqrt(x * x + y * y + z * z) || 1;
  return [x / size, y / size, z / size];
}

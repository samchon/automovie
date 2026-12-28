import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { FWN_BETA2 } from "./FWN_BETA2";
import { FWN_STRIDE } from "./FWN_STRIDE";
import type { IFastWindingBvh } from "./IFastWindingBvh";
import { evaluateFastWindingMultipole } from "./evaluateFastWindingMultipole";
import { signedSolidAngleTriangle } from "./signedSolidAngleTriangle";

/** Turns a solid angle in steradians into a winding number. */
const INV_FOUR_PI: number = 1 / (4 * Math.PI);

/**
 * Prepare the winding number of a surface at any point, from the tree of its triangles.
 *
 * The positions and moments are read at each question, so it stays good when
 * `refitFastWindingNodes` moves the surface in the same arrays. A corner shared by triangles
 * is seen from the point once.
 *
 * @param corners Three slots per triangle.
 * @param positions Flat XYZ triples of the slots.
 * @param moments The moments of the nodes.
 * @returns The number, off by `FWN_ERROR` at most, or by its rounding alone when `direct`
 *   asks for every triangle.
 */
export function prepareFastWindingNumber(
  bvh: IFastWindingBvh,
  corners: Int32Array,
  positions: Float64Array,
  moments: Float64Array,
): (x: number, y: number, z: number, direct?: boolean) => number {
  const stack: Int32Array = new Int32Array(64);
  const directions: Float64Array = new Float64Array(positions.length);
  const stamps: Uint32Array = new Uint32Array(positions.length / 3);
  let query: number = 0;

  function direction(corner: number, px: number, py: number, pz: number): number {
    const slot: number = corners[corner]!;
    const offset: number = 3 * slot;
    if (stamps[slot] === query) return offset;
    const x: number = positions[offset]! - px;
    const y: number = positions[offset + 1]! - py;
    const z: number = positions[offset + 2]! - pz;
    const d2: number = x * x + y * y + z * z;
    const length: number =
      d2 > 1e-200 && d2 < 1e200 ? Math.sqrt(d2) : hypotBinary64(x, y, z);
    if (length === 0) return -1;
    const inv: number = 1 / length;
    directions[offset] = x * inv;
    directions[offset + 1] = y * inv;
    directions[offset + 2] = z * inv;
    stamps[slot] = query;
    return offset;
  }

  return (px: number, py: number, pz: number, direct: boolean = false): number => {
    if (++query > 0xffffffff) {
      stamps.fill(0);
      query = 1;
    }
    let omega: number = 0;
    let sp: number = 0;
    stack[sp++] = 0;
    while (sp > 0) {
      const node: number = stack[--sp]!;
      const fo: number = FWN_STRIDE * node;
      const qx: number = px - moments[fo + 1]!;
      const qy: number = py - moments[fo + 2]!;
      const qz: number = pz - moments[fo + 3]!;
      const q2: number = qx * qx + qy * qy + qz * qz;
      if (!direct && q2 > FWN_BETA2 * moments[fo + 26]!) {
        const contrib: number | null = evaluateFastWindingMultipole(
          moments,
          fo,
          qx,
          qy,
          qz,
          q2,
        );
        if (contrib !== null) {
          omega += contrib;
          continue;
        }
      }
      const count: number = bvh.count[node]!;
      if (count > 0) {
        const start: number = bvh.start[node]!;
        for (let k: number = start; k < start + count; ++k) {
          const t: number = 3 * bvh.order[k]!;
          const a: number = direction(t, px, py, pz);
          const b: number = direction(t + 1, px, py, pz);
          const c: number = direction(t + 2, px, py, pz);
          if (a >= 0 && b >= 0 && c >= 0)
            omega += signedSolidAngleTriangle(directions, a, b, c);
        }
      } else {
        stack[sp++] = bvh.right[node]!;
        stack[sp++] = bvh.left[node]!;
      }
    }
    return omega * INV_FOUR_PI;
  };
}

import type { ILoftSolid } from "./ILoftSolid";
import { atan2Binary64 } from "../binary64/binary64Operations";

const stack: Int32Array = new Int32Array(128);

/**
 * Solid angle that a solid covers, seen from a point: four pi times the winding
 * number of its triangles.
 *
 * Distant nodes count as dipoles, near triangles by their solid angle (Van
 * Oosterom and Strackee 1983).
 */
export function sumLoftSolidAngles(
  solid: ILoftSolid,
  x: number,
  y: number,
  z: number,
): number {
  const { positions, triangles, nodes, dipoles } = solid;
  let angle: number = 0;
  let top: number = 0;
  stack[top++] = 0;
  while (top > 0) {
    const node: number = stack[--top]!;
    const o: number = 7 * node;
    const dx: number = dipoles[o + 3]! - x;
    const dy: number = dipoles[o + 4]! - y;
    const dz: number = dipoles[o + 5]! - z;
    const square: number = dx * dx + dy * dy + dz * dz;
    const reach: number = 2 * dipoles[o + 6]!;
    if (square > reach * reach) {
      angle +=
        (dipoles[o]! * dx +
        dipoles[o +
        1]! * dy +
        dipoles[o +
        2]! * dz) / (square *
        Math.sqrt(square));
      continue;
    }
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second > 0) {
      stack[top++] = first;
      stack[top++] = second;
      continue;
    }
    for (let k = first; k < first - second; ++k) {
      const a: number = 3 * triangles[3 * k]!;
      const b: number = 3 * triangles[3 * k + 1]!;
      const c: number = 3 * triangles[3 * k + 2]!;
      const ax: number = positions[a]! - x;
      const ay: number = positions[a + 1]! - y;
      const az: number = positions[a + 2]! - z;
      const bx: number = positions[b]! - x;
      const by: number = positions[b + 1]! - y;
      const bz: number = positions[b + 2]! - z;
      const cx: number = positions[c]! - x;
      const cy: number = positions[c + 1]! - y;
      const cz: number = positions[c + 2]! - z;
      const la: number = Math.sqrt(ax * ax + ay * ay + az * az);
      const lb: number = Math.sqrt(bx * bx + by * by + bz * bz);
      const lc: number = Math.sqrt(cx * cx + cy * cy + cz * cz);
      const volume: number = ax * (by * cz -
        bz * cy) - ay * (bx * cz -
        bz * cx) +
        az * (bx * cy -
        by * cx);
      const base: number = la * lb * lc + (ax * bx + ay * by + az * bz) * lc
        + (bx * cx +
          by * cy +
          bz * cz) * la + (cx * ax +
          cy * ay +
          cz * az) * lb;
      angle += 2 * atan2Binary64(volume, base);
    }
  }
  return angle;
}

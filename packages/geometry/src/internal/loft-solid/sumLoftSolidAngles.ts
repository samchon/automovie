import { atan2Binary64 } from "../binary64/binary64Operations";
import type { ILoftSolid } from "./ILoftSolid";

// Scratch BVH traversal stack reused on non-nested calls; nested re-entrant
// calls (e.g., from a proxy getter) allocate their own private buffer.
let solidAngleStack: Int32Array = new Int32Array(256);
let solidAngleStackBusy: boolean = false;

/**
 * Solid angle that a solid covers, seen from a point: four pi times the winding
 * number of its triangles.
 *
 * Near triangles count by their solid angle (Van Oosterom and Strackee 1983).
 * A distant node counts as its dipole where a bound on what that leaves out
 * stays below its share, by area, of 1.8 pi (still strictly below a half
 * winding of 2 pi). A node of area `A` and radius `r`, `g` metres away, leaves
 * out `2 A r / g^3` at most, because the dipole's field changes by no more than
 * `2 / g^3` for each metre. When the bounds together reach a half winding,
 * every triangle is summed, so the winding number rounds as the complete sum does.
 */
export function sumLoftSolidAngles(
  solid: ILoftSolid,
  x: number,
  y: number,
  z: number,
): number {
  const { positions, triangles, nodes, dipoles, areas } = solid;
  const nested: boolean = solidAngleStackBusy;
  let stack: Int32Array = nested ? new Int32Array(256) : solidAngleStack;
  if (!nested) solidAngleStackBusy = true;
  const totalAreaFactor: number = areas !== undefined ? 2 * areas[0]! : 0;
  const dipoleBudget: number = 1.8 * Math.PI;
  try {
    for (let omit: boolean = areas !== undefined; ; omit = false) {
      let angle: number = 0;
      let doubt: number = 0;
      let top: number = 0;
      stack[top++] = 0;
      while (top > 0) {
        const node: number = stack[--top]!;
        if (omit) {
          const o: number = 7 * node;
          const dx: number = dipoles[o + 3]! - x;
          const dy: number = dipoles[o + 4]! - y;
          const dz: number = dipoles[o + 5]! - z;
          const square: number = dx * dx + dy * dy + dz * dz;
          const radius: number = dipoles[o + 6]!;
          if (square > 4 * radius * radius) {
            const distance: number = Math.sqrt(square);
            const gap: number = distance - radius;
            const cube: number = gap * gap * gap;
            if (gap > radius && dipoleBudget * cube >= totalAreaFactor * radius) {
              angle +=
                (dipoles[o]! * dx + dipoles[o + 1]! * dy + dipoles[o + 2]! * dz) /
                (square * distance);
              doubt += (2 * areas![node]! * radius) / cube;
              continue;
            }
          }
        }
        const first: number = nodes[2 * node]!;
        const second: number = nodes[2 * node + 1]!;
        if (second > 0) {
          if (top + 2 > stack.length) {
            const grown: Int32Array = new Int32Array(stack.length * 2);
            grown.set(stack);
            if (!nested) solidAngleStack = grown;
            stack = grown;
          }
          stack[top++] = first;
          stack[top++] = second;
          continue;
        }
        const end: number = first - second;
        for (let k: number = first; k < end; ++k) {
          const t3: number = 3 * k;
          const a: number = 3 * triangles[t3]!;
          const b: number = 3 * triangles[t3 + 1]!;
          const c: number = 3 * triangles[t3 + 2]!;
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
      if (doubt === 0) return angle;
      const windings: number = angle / (4 * Math.PI);
      if (Math.abs(windings - Math.floor(windings) - 0.5) > doubt / (4 * Math.PI))
        return angle;
    }
  } finally {
    if (!nested) solidAngleStackBusy = false;
  }
}

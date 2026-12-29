import type { ILoftSolid } from "./ILoftSolid";

// Non-re-entrant traversal stack reused across flat BVH ray-segment walks.
let crossStack: Int32Array = new Int32Array(256);

/**
 * How many more times a segment leaves a solid than it enters it, among the
 * triangles under one hierarchy node.
 *
 * Along the segment the axes shear, so that its line becomes the origin of a
 * plane. Triangles that share an edge compute the same number for it with
 * opposite signs, so the segment passes exactly one of them. A line that meets
 * an edge exactly counts as shifted aside by a vanishing step.
 *
 * @reference Woop, Benthin and Wald 2013, "Watertight Ray/Triangle
 *   Intersection", JCGT 2(1):65-82: the sheared axes and the edge functions.
 */
export function crossLoftSolid(
  { positions, triangles, nodes, bounds }: ILoftSolid, root: number,
  fx: number, fy: number, fz: number, tx: number, ty: number, tz: number,
  leaves?: Int32Array,
): number {
  const dx: number = tx - fx;
  const dy: number = ty - fy;
  const dz: number = tz - fz;
  const wx: number = dx < 0 ? -dx : dx;
  const wy: number = dy < 0 ? -dy : dy;
  const wz: number = dz < 0 ? -dz : dz;
  // The longest direction becomes the depth. The other two follow it in turn.
  const depth: number = wx >= wy && wx >= wz ? 0 : wy >= wz ? 1 : 2;
  const long: number = depth === 0 ? dx : depth === 1 ? dy : dz;
  if (long === 0) return 0;
  const u: number = depth === 2 ? 0 : depth + 1;
  const v: number = depth === 0 ? 2 : depth - 1;
  const ou: number = u === 0 ? fx : u === 1 ? fy : fz;
  const ov: number = v === 0 ? fx : v === 1 ? fy : fz;
  const od: number = depth === 0 ? fx : depth === 1 ? fy : fz;
  const su: number = (u === 0 ? dx : u === 1 ? dy : dz) / long;
  const sv: number = (v === 0 ? dx : v === 1 ? dy : dz) / long;
  const ix: number = 1 / dx;
  const iy: number = 1 / dy;
  const iz: number = 1 / dz;
  // Reciprocals of tiny nonzero direction components can overflow.
  const ixFinite: boolean = Math.abs(ix) !== Infinity;
  const iyFinite: boolean = Math.abs(iy) !== Infinity;
  const izFinite: boolean = Math.abs(iz) !== Infinity;
  const fastSlab: boolean =
    dx !== 0 && dy !== 0 && dz !== 0 && ixFinite && iyFinite && izFinite;
  const xPos: boolean = ix > 0;
  const yPos: boolean = iy > 0;
  const zPos: boolean = iz > 0;
  const epsX: number = 1e-11 * wx + 1e-12;
  const epsY: number = 1e-11 * wy + 1e-12;
  const epsZ: number = 1e-11 * wz + 1e-12;
  const segMinX: number = (fx < tx ? fx : tx) - epsX;
  const segMaxX: number = (fx < tx ? tx : fx) + epsX;
  const segMinY: number = (fy < ty ? fy : ty) - epsY;
  const segMaxY: number = (fy < ty ? ty : fy) + epsY;
  const segMinZ: number = (fz < tz ? fz : tz) - epsZ;
  const segMaxZ: number = (fz < tz ? tz : fz) + epsZ;
  const posLong: boolean = long > 0;
  let sum: number = 0;

  if (leaves !== undefined) {
    for (let i: number = 0; i < leaves.length; ++i) {
      const node: number = leaves[i]!;
      const k6: number = 6 * node;
      const bx0: number = bounds[k6]!;
      const bx1: number = bounds[k6 + 3]!;
      if (bx1 < segMinX || bx0 > segMaxX) continue;
      const by0: number = bounds[k6 + 1]!;
      const by1: number = bounds[k6 + 4]!;
      if (by1 < segMinY || by0 > segMaxY) continue;
      const bz0: number = bounds[k6 + 2]!;
      const bz1: number = bounds[k6 + 5]!;
      if (bz1 < segMinZ || bz0 > segMaxZ) continue;
      let enter: number = 0;
      let leave: number = 1;
      if (fastSlab) {
        const tx0: number = ((xPos ? bx0 : bx1) - fx) * ix;
        const tx1: number = ((xPos ? bx1 : bx0) - fx) * ix;
        if (tx0 > enter) enter = tx0;
        if (tx1 < leave) leave = tx1;
        const ty0: number = ((yPos ? by0 : by1) - fy) * iy;
        const ty1: number = ((yPos ? by1 : by0) - fy) * iy;
        if (ty0 > enter) enter = ty0;
        if (ty1 < leave) leave = ty1;
        const tz0: number = ((zPos ? bz0 : bz1) - fz) * iz;
        const tz1: number = ((zPos ? bz1 : bz0) - fz) * iz;
        if (tz0 > enter) enter = tz0;
        if (tz1 < leave) leave = tz1;
      } else {
        if (dx === 0) {
          if (fx < bx0 || fx > bx1) continue;
        } else if (ixFinite) {
          const a: number = (bx0 - fx) * ix;
          const b: number = (bx1 - fx) * ix;
          if (a < b) {
            if (a > enter) enter = a;
            if (b < leave) leave = b;
          } else {
            if (b > enter) enter = b;
            if (a < leave) leave = a;
          }
        }
        if (dy === 0) {
          if (fy < by0 || fy > by1) continue;
        } else if (iyFinite) {
          const a: number = (by0 - fy) * iy;
          const b: number = (by1 - fy) * iy;
          if (a < b) {
            if (a > enter) enter = a;
            if (b < leave) leave = b;
          } else {
            if (b > enter) enter = b;
            if (a < leave) leave = a;
          }
        }
        if (dz === 0) {
          if (fz < bz0 || fz > bz1) continue;
        } else if (izFinite) {
          const a: number = (bz0 - fz) * iz;
          const b: number = (bz1 - fz) * iz;
          if (a < b) {
            if (a > enter) enter = a;
            if (b < leave) leave = b;
          } else {
            if (b > enter) enter = b;
            if (a < leave) leave = a;
          }
        }
      }
      if (enter > leave + 1e-12) continue;
      const first: number = nodes[2 * node]!;
      const second: number = nodes[2 * node + 1]!;
      for (let k: number = 3 * first; k < 3 * (first - second); k += 3) {
        const a: number = 3 * triangles[k]!;
        const b: number = 3 * triangles[k + 1]!;
        const c: number = 3 * triangles[k + 2]!;
        const ad: number = positions[a + depth]! - od;
        const bd: number = positions[b + depth]! - od;
        const cd: number = positions[c + depth]! - od;
        if (posLong) {
          if ((ad <= 0 && bd <= 0 && cd <= 0) || (ad > long && bd > long && cd > long)) continue;
        } else {
          if ((ad >= 0 && bd >= 0 && cd >= 0) || (ad < long && bd < long && cd < long)) continue;
        }
        const au: number = positions[a + u]! - ou - su * ad;
        const av: number = positions[a + v]! - ov - sv * ad;
        const bu: number = positions[b + u]! - ou - su * bd;
        const bv: number = positions[b + v]! - ov - sv * bd;
        const cu: number = positions[c + u]! - ou - su * cd;
        const cv: number = positions[c + v]! - ov - sv * cd;
        const ea: number = bu * cv - bv * cu;
        const eb: number = cu * av - cv * au;
        const ec: number = au * bv - av * bu;
        const ta: number = ea || bv - cv || cu - bu;
        const side: number = ta > 0 ? 1 : ta < 0 ? -1 : 0;
        if (side === 0) continue;
        const tb: number = eb || cv - av || au - cu;
        if ((tb > 0 ? 1 : tb < 0 ? -1 : 0) !== side) continue;
        const tc: number = ec || av - bv || bu - au;
        if ((tc > 0 ? 1 : tc < 0 ? -1 : 0) !== side) continue;
        const area: number = ea + eb + ec;
        const share: number = (ea * ad + eb * bd + ec * cd) / area / long;
        if (share > 0 && share <= 1) sum += posLong ? side : -side;
      }
    }
    return sum;
  }

  let stack: Int32Array = crossStack;
  let top: number = 0;
  stack[top++] = root;
  while (top > 0) {
    const node: number = stack[--top]!;
    // Rounding must not lose a box. A parallel segment inside or on a slab
    // boundary stays inclusive on all three axes.
    const k6: number = 6 * node;
    const bx0: number = bounds[k6]!;
    const bx1: number = bounds[k6 + 3]!;
    if (bx1 < segMinX || bx0 > segMaxX) continue;
    const by0: number = bounds[k6 + 1]!;
    const by1: number = bounds[k6 + 4]!;
    if (by1 < segMinY || by0 > segMaxY) continue;
    const bz0: number = bounds[k6 + 2]!;
    const bz1: number = bounds[k6 + 5]!;
    if (bz1 < segMinZ || bz0 > segMaxZ) continue;
    let enter: number = 0;
    let leave: number = 1;
    if (fastSlab) {
      const tx0: number = ((xPos ? bx0 : bx1) - fx) * ix;
      const tx1: number = ((xPos ? bx1 : bx0) - fx) * ix;
      if (tx0 > enter) enter = tx0;
      if (tx1 < leave) leave = tx1;
      const ty0: number = ((yPos ? by0 : by1) - fy) * iy;
      const ty1: number = ((yPos ? by1 : by0) - fy) * iy;
      if (ty0 > enter) enter = ty0;
      if (ty1 < leave) leave = ty1;
      const tz0: number = ((zPos ? bz0 : bz1) - fz) * iz;
      const tz1: number = ((zPos ? bz1 : bz0) - fz) * iz;
      if (tz0 > enter) enter = tz0;
      if (tz1 < leave) leave = tz1;
    } else {
      if (dx === 0) {
        if (fx < bx0 || fx > bx1) continue;
      } else if (ixFinite) {
        const a: number = (bx0 - fx) * ix;
        const b: number = (bx1 - fx) * ix;
        if (a < b) {
          if (a > enter) enter = a;
          if (b < leave) leave = b;
        } else {
          if (b > enter) enter = b;
          if (a < leave) leave = a;
        }
      }
      if (dy === 0) {
        if (fy < by0 || fy > by1) continue;
      } else if (iyFinite) {
        const a: number = (by0 - fy) * iy;
        const b: number = (by1 - fy) * iy;
        if (a < b) {
          if (a > enter) enter = a;
          if (b < leave) leave = b;
        } else {
          if (b > enter) enter = b;
          if (a < leave) leave = a;
        }
      }
      if (dz === 0) {
        if (fz < bz0 || fz > bz1) continue;
      } else if (izFinite) {
        const a: number = (bz0 - fz) * iz;
        const b: number = (bz1 - fz) * iz;
        if (a < b) {
          if (a > enter) enter = a;
          if (b < leave) leave = b;
        } else {
          if (b > enter) enter = b;
          if (a < leave) leave = a;
        }
      }
    }
    if (enter > leave + 1e-12) continue;
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second > 0) {
      if (top + 2 > stack.length) {
        const grown: Int32Array = new Int32Array(stack.length * 2);
        grown.set(stack);
        crossStack = grown;
        stack = grown;
      }
      stack[top++] = first;
      stack[top++] = second;
      continue;
    }
    for (let k: number = 3 * first; k < 3 * (first - second); k += 3) {
      const a: number = 3 * triangles[k]!;
      const b: number = 3 * triangles[k + 1]!;
      const c: number = 3 * triangles[k + 2]!;
      const ad: number = positions[a + depth]! - od;
      const bd: number = positions[b + depth]! - od;
      const cd: number = positions[c + depth]! - od;
      if (posLong) {
        if ((ad <= 0 && bd <= 0 && cd <= 0) || (ad > long && bd > long && cd > long)) continue;
      } else {
        if ((ad >= 0 && bd >= 0 && cd >= 0) || (ad < long && bd < long && cd < long)) continue;
      }
      const au: number = positions[a + u]! - ou - su * ad;
      const av: number = positions[a + v]! - ov - sv * ad;
      const bu: number = positions[b + u]! - ou - su * bd;
      const bv: number = positions[b + v]! - ov - sv * bd;
      const cu: number = positions[c + u]! - ou - su * cd;
      const cv: number = positions[c + v]! - ov - sv * cd;
      const ea: number = bu * cv - bv * cu;
      const eb: number = cu * av - cv * au;
      const ec: number = au * bv - av * bu;
      const ta: number = ea || bv - cv || cu - bu;
      const side: number = ta > 0 ? 1 : ta < 0 ? -1 : 0;
      if (side === 0) continue;
      const tb: number = eb || cv - av || au - cu;
      if ((tb > 0 ? 1 : tb < 0 ? -1 : 0) !== side) continue;
      const tc: number = ec || av - bv || bu - au;
      if ((tc > 0 ? 1 : tc < 0 ? -1 : 0) !== side) continue;
      const area: number = ea + eb + ec;
      const share: number = (ea * ad + eb * bd + ec * cd) / area / long;
      if (share > 0 && share <= 1) sum += posLong ? side : -side;
    }
  }
  return sum;
}

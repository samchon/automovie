import type { ILoftSolid } from "./ILoftSolid";

const stack: Int32Array = new Int32Array(128);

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
  const [dx, dy, dz]: [number, number, number] = [tx - fx, ty - fy, tz - fz];
  const [wx, wy, wz]: [number, number, number] = [
    Math.abs(dx),
    Math.abs(dy),
    Math.abs(dz),
  ];
  // The longest direction becomes the depth. The other two follow it in turn.
  const depth: number = wx >= wy && wx >= wz ? 0 : wy >= wz ? 1 : 2;
  const long: number = depth === 0 ? dx : depth === 1 ? dy : dz;
  if (long === 0) return 0;
  const u: number = depth === 2 ? 0 : depth + 1;
  const v: number = depth === 0 ? 2 : depth - 1;
  const from: readonly [number, number, number] = [fx, fy, fz];
  const along: readonly [number, number, number] = [dx, dy, dz];
  const [ou, ov, od]: [number, number, number] = [
    from[u]!,
    from[v]!,
    from[depth]!,
  ];
  const [su, sv]: [number, number] = [along[u]! / long, along[v]! / long];
  const [ix, iy, iz]: [number, number, number] = [1 / dx, 1 / dy, 1 / dz];
  let sum: number = 0;
  if (leaves !== undefined) {
    for (let i: number = 0; i < leaves.length; ++i) {
      const node: number = leaves[i]!;
      const k6: number = 6 * node;
      const ax: number = (bounds[k6]! - fx) * ix;
      const bx: number = (bounds[k6 + 3]! - fx) * ix;
      const ay: number = (bounds[k6 + 1]! - fy) * iy;
      const by: number = (bounds[k6 + 4]! - fy) * iy;
      const az: number = (bounds[k6 + 2]! - fz) * iz;
      const bz: number = (bounds[k6 + 5]! - fz) * iz;
      const enter: number = Math.max(
        0,
        ax < bx ? ax : bx,
        ay < by ? ay : by,
        az < bz ? az : bz,
      );
      const leave: number = Math.min(
        1,
        ax > bx ? ax : bx,
        ay > by ? ay : by,
        az > bz ? az : bz,
      );
      if (enter > leave + 1e-12) continue;
      const first: number = nodes[2 * node]!;
      const second: number = nodes[2 * node + 1]!;
      for (let k = 3 * first; k < 3 * (first - second); k += 3) {
        const a: number = 3 * triangles[k]!;
        const b: number = 3 * triangles[k + 1]!;
        const c: number = 3 * triangles[k + 2]!;
        const ad: number = positions[a + depth]! - od;
        const bd: number = positions[b + depth]! - od;
        const cd: number = positions[c + depth]! - od;
        const au: number = positions[a + u]! - ou - su * ad;
        const av: number = positions[a + v]! - ov - sv * ad;
        const bu: number = positions[b + u]! - ou - su * bd;
        const bv: number = positions[b + v]! - ov - sv * bd;
        const cu: number = positions[c + u]! - ou - su * cd;
        const cv: number = positions[c + v]! - ov - sv * cd;
        const ea: number = bu * cv - bv * cu;
        const eb: number = cu * av - cv * au;
        const ec: number = au * bv - av * bu;
        const side: number = Math.sign(ea || bv - cv || cu - bu);
        if (
          side === 0 ||
          side !== Math.sign(eb || cv - av || au - cu) ||
          side !== Math.sign(ec || av - bv || bu - au)
        )
          continue;
        const area: number = ea + eb + ec;
        const share: number = (ea * ad + eb * bd + ec * cd) / area / long;
        if (share > 0 && share <= 1) sum += long > 0 ? side : -side;
      }
    }
    return sum;
  }
  let top: number = 0;
  stack[top++] = root;
  while (top > 0) {
    const node: number = stack[--top]!;
    const k6: number = 6 * node;
    const [ax, bx] = [(bounds[k6]! - fx) * ix, (bounds[k6 + 3]! - fx) * ix];
    const [ay, by] = [(bounds[k6 + 1]! - fy) * iy, (bounds[k6 + 4]! - fy) * iy];
    const [az, bz] = [(bounds[k6 + 2]! - fz) * iz, (bounds[k6 + 5]! - fz) * iz];
    const enter: number = Math.max(
      0,
      Math.min(ax, bx),
      Math.min(ay, by),
      Math.min(az, bz),
    );
    const leave: number = Math.min(
      1,
      Math.max(ax, bx),
      Math.max(ay, by),
      Math.max(az, bz),
    );
    // Rounding must not lose a box. A segment within a side of it has no number
    // here and goes on as well.
    if (enter > leave + 1e-12) continue;
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second > 0) {
      stack[top++] = first;
      stack[top++] = second;
      continue;
    }
    for (let k = 3 * first; k < 3 * (first - second); k += 3) {
      const a: number = 3 * triangles[k]!;
      const b: number = 3 * triangles[k + 1]!;
      const c: number = 3 * triangles[k + 2]!;
      const ad: number = positions[a + depth]! - od;
      const bd: number = positions[b + depth]! - od;
      const cd: number = positions[c + depth]! - od;
      const au: number = positions[a + u]! - ou - su * ad;
      const av: number = positions[a + v]! - ov - sv * ad;
      const bu: number = positions[b + u]! - ou - su * bd;
      const bv: number = positions[b + v]! - ov - sv * bd;
      const cu: number = positions[c + u]! - ou - su * cd;
      const cv: number = positions[c + v]! - ov - sv * cd;
      const ea: number = bu * cv - bv * cu;
      const eb: number = cu * av - cv * au;
      const ec: number = au * bv - av * bu;
      const side: number = Math.sign(ea || bv - cv || cu - bu);
      if (
        side === 0 ||
        side !== Math.sign(eb || cv - av || au - cu) ||
        side !== Math.sign(ec || av - bv || bu - au)
      )
        continue;
      const area: number = ea + eb + ec;
      const share: number = (ea * ad + eb * bd + ec * cd) / area / long;
      if (share > 0 && share <= 1) sum += long > 0 ? side : -side;
    }
  }
  return sum;
}

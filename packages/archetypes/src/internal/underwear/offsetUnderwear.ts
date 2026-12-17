import type { IUnderwearShell } from "./IUnderwearShell";
import type { UnderwearPlane } from "./UnderwearPlane";
import { prepareUnderwearOwners } from "./prepareUnderwearOwners";
import { redirectUnderwear } from "./redirectUnderwear";
import { separateUnderwear } from "./separateUnderwear";

/**
 * Move a fitted layer 2 mm from its anchors, or less where the skin turns
 * concave too sharply for that distance or facing skin walls stand closer
 * than their two offsets, but no nearer than the minimum to the skin planes
 * each course can clear. Each update starts from the unoffset skin anchors.
 * A draw can reuse one buffer at least as long as the largest layer's XYZ
 * array, and one workspace at least 5/3 as long. Each update allocates its
 * contact search.
 *
 * @param outward Writes every vertex's outward direction in place of the
 *   layer's own area-weighted normals.
 * @param owners Masks from `prepareUnderwearOwners` for these triangles.
 */
export function offsetUnderwear(
  shell: IUnderwearShell,
  scratch?: Float64Array,
  outward?: (normals: Float64Array) => void,
  workspace?: Float64Array,
  owners?: Uint8Array,
  incident?: (emit: UnderwearPlane) => void,
): void {
  const { positions: p, indices }: IUnderwearShell = shell;
  const count: number = p.length / 3;
  if (scratch !== undefined && scratch.length < p.length)
    throw new RangeError("Insufficient garment normal storage.");
  if (workspace !== undefined && workspace.length < 5 * count)
    throw new RangeError("Insufficient garment offset storage.");
  const normals: Float64Array = scratch === undefined
    ? new Float64Array(p.length)
    : scratch.fill(0, 0, p.length);
  const work: Float64Array = workspace ?? new Float64Array(5 * count);
  const unrelaxed: Float64Array = work.subarray(0, p.length);
  const next: Float64Array = work.subarray(p.length, p.length + count);
  const scale: Float64Array = work.subarray(
    p.length + count,
    p.length + 2 * count,
  );
  if (outward) outward(normals);
  else
    for (let i = 0; i < indices.length; i += 3) {
      const a: number = indices[i]! * 3;
      const b: number = indices[i + 1]! * 3;
      const c: number = indices[i + 2]! * 3;
      const x: number = p[b]! - p[a]!;
      const y: number = p[b + 1]! - p[a + 1]!;
      const z: number = p[b + 2]! - p[a + 2]!;
      const u: number = p[c]! - p[a]!;
      const v: number = p[c + 1]! - p[a + 1]!;
      const w: number = p[c + 2]! - p[a + 2]!;
      const nx: number = y * w - z * v;
      const ny: number = z * u - x * w;
      const nz: number = x * v - y * u;
      for (let k = i; k < i + 3; ++k) {
        const j: number = indices[k]! * 3;
        normals[j]! += nx;
        normals[j + 1]! += ny;
        normals[j + 2]! += nz;
      }
    }
  function normalize(i: number): void {
    const length: number = Math.hypot(
      normals[i]!,
      normals[i + 1]!,
      normals[i + 2]!,
    );
    if (!Number.isFinite(length))
      throw new Error("Nonfinite garment geometry.");
    if (length === 0) return;
    const factor: number = DISTANCE / length;
    for (let j: number = i; j < i + 3; ++j) normals[j]! *= factor;
  }
  for (let i: number = 0; i < p.length; i += 3) {
    normalize(i);
    for (let j: number = i; j < i + 3; ++j)
      unrelaxed[j] = normals[j]! / DISTANCE;
  }

  // Across a concavity the normal offset can contract an edge past zero.
  // For anchor edge e and offset difference d, target half the original
  // projected span, halfway between collapse and rigid translation:
  // e·(e + (1 - 2t)d) = |e|²/2. Exchange a fraction t of each displacement
  // and restore both lengths. An opposite sweep reduces traversal bias.
  // Neighbour corrections can still conflict. Check the final posed mesh
  // independently, including skin contact and reversed nearest faces.
  function relax(k: number): void {
    const a: number = 3 * indices[k]!;
    const b: number = 3 * indices[k % 3 === 2 ? k - 2 : k + 1]!;
    const x: number = p[b]! - p[a]!;
    const y: number = p[b + 1]! - p[a + 1]!;
    const z: number = p[b + 2]! - p[a + 2]!;
    const half: number = (x * x + y * y + z * z) / 2;
    const dot: number = x * (normals[b]! - normals[a]!) +
      y * (normals[b + 1]! - normals[a + 1]!) +
      z * (normals[b + 2]! - normals[a + 2]!);
    if (dot >= -half) return;
    const t: number = (1 + half / dot) / 2;
    for (let j: number = 0; j < 3; ++j) {
      const delta: number = (normals[b + j]! - normals[a + j]!) * t;
      normals[a + j]! += delta;
      normals[b + j]! -= delta;
    }
    normalize(a);
    normalize(b);
  }
  for (let k: number = 0; k < indices.length; ++k) relax(k);
  for (let k: number = indices.length - 1; k >= 0; --k) relax(k);

  // Each direction keeps its relaxed course. The shell check measures a
  // vertex's gap along its unrelaxed outward normal, and witness rays measure
  // the gap inside triangles along the skin normal. Anchors lie on the skin,
  // so a layer triangle shares the plane of the skin triangle holding it, and
  // its height above that plane is linear across it: its corners bound it.
  // Along a course whose cosine to such a normal is c, the gap reaches the
  // minimum at MINIMUM / c. For a missed plane, try the joint normal
  // cone before leaving an infeasible corner to the coverage check.
  // Converting a coordinate c to Float32 moves it at most 2^-24 |c| and |c|
  // stays within the anchor's plus DISTANCE, so the minimum adds twice that
  // bound: one for the conversion and one, 2^29 times larger than needed, for
  // the binary64 rounding of this offset and of the check.
  function minimum(i: number): number {
    return MINIMUM +
      2 ** -23 * (Math.abs(p[i]!) +
        Math.abs(p[i + 1]!) +
        Math.abs(p[i + 2]!) +
        3 * DISTANCE);
  }
  // Until the floors are set, each course's lowest reachable cosine.
  const lowest: Float64Array = scale.fill(Infinity);
  const missing = new Set<number>();
  function reach(
    i: number,
    x: number,
    y: number,
    z: number,
    length: number,
  ): void {
    const cos: number = (normals[i]! * x +
      normals[i +
      1]! * y +
      normals[i +
      2]! * z) /
      (length * DISTANCE);
    if (cos * DISTANCE > minimum(i))
      lowest[i /
      3] = Math.min(lowest[i / 3]!, cos);
    else missing.add(i);
  }
  function visit(emit: UnderwearPlane): void {
    for (let i: number = 0; i < p.length; i += 3)
      emit(i, unrelaxed[i]!, unrelaxed[i + 1]!, unrelaxed[i + 2]!, 1);
    for (let k: number = 0; k < indices.length; k += 3) {
      const a: number = 3 * indices[k]!;
      const b: number = 3 * indices[k + 1]!;
      const c: number = 3 * indices[k + 2]!;
      const ux: number = p[b]! - p[a]!;
      const uy: number = p[b + 1]! - p[a + 1]!;
      const uz: number = p[b + 2]! - p[a + 2]!;
      const vx: number = p[c]! - p[a]!;
      const vy: number = p[c + 1]! - p[a + 1]!;
      const vz: number = p[c + 2]! - p[a + 2]!;
      const nx: number = uy * vz - uz * vy;
      const ny: number = uz * vx - ux * vz;
      const nz: number = ux * vy - uy * vx;
      const length: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (!(length > 0)) continue;
      emit(a, nx, ny, nz, length);
      emit(b, nx, ny, nz, length);
      emit(c, nx, ny, nz, length);
    }
    incident?.(emit);
  }
  visit(reach);
  if (missing.size)
    redirectUnderwear(missing, visit, normals, lowest, DISTANCE, minimum);
  // Each vertex then starts at its floor, with the excess beyond it to go.
  const start: Float64Array = unrelaxed;
  const excess: Float64Array = normals;
  for (let v: number = 0; v < count; ++v) {
    const i: number = 3 * v;
    const fraction: number = lowest[v]! < Infinity
      ? minimum(i) / lowest[v]! / DISTANCE
      : 1;
    for (let j: number = i; j < i + 3; ++j) {
      start[j] = p[j]! + fraction * normals[j]!;
      excess[j] = (1 - fraction) * normals[j]!;
    }
    scale[v] = 1;
  }
  // Where the skin turns concave faster than the remaining distance, relaxed
  // directions can still turn a triangle over. Offset each vertex to its
  // floor plus a scaled share of the excess beyond it. A triangle's area
  // along its anchor normal N is then N·((e + t d) × (f + t g)) for floor
  // edges e, f and excess edge differences d, g: quadratic in a common factor
  // t of its three current shares. Its first positive root is where the
  // triangle collapses, the flip bound of a flip-avoiding line search
  // (Smith and Schaefer 2015, "Bijective parameterization with free
  // boundaries", ACM TOG 34(4):70). Halve the three shares to that root, as
  // relax halves toward collapse, and sweep until no triangle turns. Shares
  // only fall and a triangle without excess keeps its floor area, so the
  // sweeps end. A triangle already turned at its floor follows a skin fold
  // sharper than the minimum gap; leave it to the coverage check.
  function shrink(i: number): boolean {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const ux: number = p[b]! - p[a]!;
    const uy: number = p[b + 1]! - p[a + 1]!;
    const uz: number = p[b + 2]! - p[a + 2]!;
    const vx: number = p[c]! - p[a]!;
    const vy: number = p[c + 1]! - p[a + 1]!;
    const vz: number = p[c + 2]! - p[a + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const sa: number = scale[a / 3]!;
    const sb: number = scale[b / 3]!;
    const sc: number = scale[c / 3]!;
    const ex: number = start[b]! - start[a]!;
    const ey: number = start[b + 1]! - start[a + 1]!;
    const ez: number = start[b + 2]! - start[a + 2]!;
    const fx: number = start[c]! - start[a]!;
    const fy: number = start[c + 1]! - start[a + 1]!;
    const fz: number = start[c + 2]! - start[a + 2]!;
    const dx: number = sb * excess[b]! - sa * excess[a]!;
    const dy: number = sb * excess[b + 1]! - sa * excess[a + 1]!;
    const dz: number = sb * excess[b + 2]! - sa * excess[a + 2]!;
    const gx: number = sc * excess[c]! - sa * excess[a]!;
    const gy: number = sc * excess[c + 1]! - sa * excess[a + 1]!;
    const gz: number = sc * excess[c + 2]! - sa * excess[a + 2]!;
    const constant: number = nx * (ey * fz -
      ez * fy) + ny * (ez * fx -
      ex * fz) +
      nz * (ex * fy - ey * fx);
    if (!(constant > 0)) return false;
    const linear: number =
      nx * (ey * gz - ez * gy + dy * fz - dz * fy) +
      ny * (ez * gx - ex * gz + dz * fx - dx * fz) +
      nz * (ex * gy - ey * gx + dx * fy - dy * fx);
    const quadratic: number = nx * (dy * gz -
      dz * gy) + ny * (dz * gx -
      dx * gz) +
      nz * (dx * gy - dy * gx);
    let root: number = Infinity;
    if (quadratic === 0) {
      if (linear < 0) root = -constant / linear;
    } else {
      const discriminant: number = linear * linear - 4 * quadratic * constant;
      if (discriminant >= 0) {
        // The stable pair of roots q / quadratic and constant / q.
        const q: number = -(linear +
          (linear < 0 ? -1 : 1) * Math.sqrt(discriminant)) /
          2;
        const first: number = q / quadratic;
        const second: number = constant / q;
        if (first > 0) root = first;
        if (second > 0 && second < root) root = second;
      }
    }
    if (!(root <= 1)) return false;
    scale[a / 3]! *= root / 2;
    scale[b / 3]! *= root / 2;
    scale[c / 3]! *= root / 2;
    return true;
  }
  // The first pass certifies every face. During separation only faces
  // incident to a changed share can lose that certificate. Mark neighbours
  // immediately so later faces still see each shrink in the original order.
  function settle(moved?: Uint8Array): void {
    for (let turned: boolean = true; turned;) {
      turned = false;
      for (let i: number = 0; i < indices.length; i += 3) {
        const a: number = indices[i]!;
        const b: number = indices[i + 1]!;
        const c: number = indices[i + 2]!;
        if (moved && !moved[a] && !moved[b] && !moved[c]) continue;
        if (!shrink(i)) continue;
        turned = true;
        if (moved) {
          moved[a] = 1;
          moved[b] = 1;
          moved[c] = 1;
        }
      }
    }
  }
  settle();
  separateUnderwear(
    p,
    start,
    excess,
    scale,
    next,
    indices,
    owners ?? prepareUnderwearOwners(indices, count),
    settle,
  );
  for (let v: number = 0; v < count; ++v)
    for (let i: number = 3 *
      v; i < 3 * v + 3; ++i)
      p[i] = start[i]! + scale[v]! * excess[i]!;
}

/** Design distance from each anchor. */
const DISTANCE: number = 0.002;

/**
 * The nearest the layer may stand, the minimum standoff of the underwear
 * coverage check, which keeps an opaque layer depth-separable from skin.
 */
const MINIMUM: number = 0.0005;

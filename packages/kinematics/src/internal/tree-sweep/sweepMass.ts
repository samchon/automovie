import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { ISweptLinks } from "./ISweptLinks";

const RADIAN: number = Math.PI / 180;

/** One kilogram at the origin of a link. */
const POINT: IAutoMovieRigMass = {
  mass: 1,
  centre: { x: 0, y: 0, z: 0 },
  moments: { x: 0, y: 0, z: 0 },
  products: { x: 0, y: 0, z: 0 },
};

/**
 * Weigh a body from its last links to the root.
 *
 * Each link gathers the mass, the first moment and the inertia of everything that hangs
 * on it, about the root's origin. One freedom then moves that mass as one rigid part, so
 * its momentum is one product.
 *
 * @reference [Pinocchio](https://github.com/stack-of-tasks/pinocchio): backward center-of-mass and centroidal momentum sweeps.
 *
 * Where nothing weighs anything the links count alike, as points at their origins, so that the
 * centre has a place. The mass and the momentum are 0 then.
 *
 * What came off is a body of its own and counts no more, neither does a freedom behind it.
 *
 * @param masses The mass of each link, by its number.
 * @param demand Which maps or products to return.
 * @param pose The root motion for a product, or null for matrices alone.
 * @param rates Joint rates for the product, or null when none contribute.
 */
export function sweepMass(
  rig: IAutoMovieResolvedRig,
  { frames, turns, shifts, parted }: ISweptLinks,
  masses: readonly IAutoMovieRigMass[],
  demand: Exclude<AutoMovieKinematicsTreeSweep.IWant["mass"], false | undefined>,
  pose: IAutoMovieResolvedPose.IBody | null,
  rates: Float64Array | null,
): Pick<AutoMovieKinematicsTreeSweep.ISweep, "mass" | "centre" | "inertia" | "action"> {
  // Whether each link still hangs on the root. A parent stands before its children.
  const linkCount: number = rig.links.length;
  const hasParted: boolean = parted.size > 0;
  const hangs = new Uint8Array(linkCount);
  let rigid = false;
  let anyMass: boolean = false;
  for (let link: number = 0; link < linkCount; ++link) {
    const ok: boolean =
      (!hasParted || !parted.has(link)) &&
      (link === 0 || hangs[rig.links[link]!.parent] === 1);
    if (ok) {
      hangs[link] = 1;
      if (link > 0 && rig.links[link]!.count === 0) rigid = true;
      if (masses[link]!.mass !== 0) anyMass = true;
    }
  }
  const full: boolean = demand === true;
  const inertia: boolean = demand === "inertia" || demand === "actionInertia";
  const action: boolean = demand === "action" || demand === "actionInertia";
  const angular = pose?.velocity?.angular;
  const rotating: boolean = !!(angular && (angular.x || angular.y || angular.z));
  const tensors: boolean = anyMass && (full || inertia || (action && (rotating ||
    !!rates?.some((rate, index) => {
      if (rate === 0) return false;
      const { motion, link } = rig.coordinates[index]!;
      return motion !== "slide" && link >= 0 && hangs[link] === 1;
    }))));
  // Mass and first moments are enough for centres and for massless point velocities.
  const stride: number = tensors ? 10 : 4;
  // The first child gathered into an empty parent can use its row if no
  // joint ever needs the child's separate momentum. Keep the other rows
  // until their turn so branches add in the original binary64 order.
  const rows = rigid ? new Uint32Array(linkCount) : null;
  let size = linkCount;
  if (rows) {
    for (let link = 1; link < linkCount; ++link)
      if (hangs[link]) rows[rig.links[link]!.parent] = link;
    for (let link = linkCount - 1; link > 0; --link) {
      if (!hangs[link]) continue;
      const { parent, count } = rig.links[link]!;
      if (count === 0 && rows[parent] === link) hangs[link] = 2;
    }
    rows[0] = 0;
    size = 1;
    for (let link = 1; link < linkCount; ++link) {
      if (!hangs[link]) continue;
      rows[link] = hangs[link] === 2 ? rows[rig.links[link]!.parent]! : size++;
    }
  }
  const hung = new Float64Array(stride * size);
  const ox: number = frames[0]!;
  const oy: number = frames[1]!;
  const oz: number = frames[2]!;
  for (let link: number = masses.length - 1; link >= 0; --link) {
    if (!hangs[link]) continue;
    const own: IAutoMovieRigMass = anyMass ? masses[link]! : POINT;
    const { mass, centre } = own;
    const at: number = stride * (rows?.[link] ?? link);
    const fOff: number = 7 * link;
    const qa: number = frames[fOff + 3]!;
    const qb: number = frames[fOff + 4]!;
    const qc: number = frames[fOff + 5]!;
    const qw: number = frames[fOff + 6]!;

    const cx0: number = centre.x;
    const cy0: number = centre.y;
    const cz0: number = centre.z;
    const tcx: number = 2 * (qb * cz0 - qc * cy0);
    const tcy: number = 2 * (qc * cx0 - qa * cz0);
    const tcz: number = 2 * (qa * cy0 - qb * cx0);
    const x: number = frames[fOff]! - ox +
      (cx0 + qw * tcx + qb * tcz -
      qc * tcy);
    const y: number = frames[fOff +
      1]! - oy +
      (cy0 + qw * tcy + qc * tcx -
      qa * tcz);
    const z: number = frames[fOff +
      2]! - oz +
      (cz0 + qw * tcz + qa * tcy -
      qb * tcx);

    const h0: number = hung[at]! + mass;
    const h1: number = hung[at + 1]! + mass * x;
    const h2: number = hung[at + 2]! + mass * y;
    const h3: number = hung[at + 3]! + mass * z;
    hung[at] = h0;
    hung[at + 1] = h1;
    hung[at + 2] = h2;
    hung[at + 3] = h3;
    const parent = rig.links[link]!.parent;
    const behind = link > 0 && hangs[link] !== 2 ? stride * (rows?.[parent] ?? parent) : -1;
    if (behind >= 0) {
      hung[behind] = hung[behind]! + h0;
      hung[behind + 1] = hung[behind + 1]! + h1;
      hung[behind + 2] = hung[behind + 2]! + h2;
      hung[behind + 3] = hung[behind + 3]! + h3;
    }
    if (!tensors) continue;
    const { moments, products } = own;
    // Link basis columns turned by quaternion `(qa, qb, qc, qw)` (matches `turnVector` on e_x, e_y, e_z).
    const r00: number = 1 - 2 * (qb * qb + qc * qc);
    const r10: number = 2 * (qa * qb + qw * qc);
    const r20: number = 2 * (qa * qc - qw * qb);
    const r01: number = 2 * (qa * qb - qw * qc);
    const r11: number = 1 - 2 * (qa * qa + qc * qc);
    const r21: number = 2 * (qb * qc + qw * qa);
    const r02: number = 2 * (qa * qc + qw * qb);
    const r12: number = 2 * (qb * qc - qw * qa);
    const r22: number = 1 - 2 * (qa * qa + qb * qb);

    const mx: number = moments.x;
    const my: number = moments.y;
    const mz: number = moments.z;
    const pxp: number = products.x;
    const pyp: number = products.y;
    const pzp: number = products.z;

    // Row 0..2 of `R * I_local`
    const a0: number = mx * r00 + pzp * r01 + pyp * r02;
    const b0: number = pzp * r00 + my * r01 + pxp * r02;
    const c0: number = pyp * r00 + pxp * r01 + mz * r02;
    const a1: number = mx * r10 + pzp * r11 + pyp * r12;
    const b1: number = pzp * r10 + my * r11 + pxp * r12;
    const c1: number = pyp * r10 + pxp * r11 + mz * r12;
    const a2: number = mx * r20 + pzp * r21 + pyp * r22;
    const b2: number = pzp * r20 + my * r21 + pxp * r22;
    const c2: number = pyp * r20 + pxp * r21 + mz * r22;

    const h4: number = hung[at +
      4]! +
      (r00 * a0 +
      r01 * b0 +
      r02 * c0 +
      mass * (y * y +
      z * z));
    const h5: number = hung[at +
      5]! +
      (r10 * a1 +
      r11 * b1 +
      r12 * c1 +
      mass * (z * z +
      x * x));
    const h6: number = hung[at +
      6]! +
      (r20 * a2 +
      r21 * b2 +
      r22 * c2 +
      mass * (x * x +
      y * y));
    const h7: number = hung[at +
      7]! +
      (r10 * a2 + r11 * b2 + r12 * c2 -
      mass * y * z);
    const h8: number = hung[at +
      8]! +
      (r20 * a0 + r21 * b0 + r22 * c0 -
      mass * z * x);
    const h9: number = hung[at +
      9]! +
      (r00 * a1 + r01 * b1 + r02 * c1 -
      mass * x * y);
    hung[at + 4] = h4;
    hung[at + 5] = h5;
    hung[at + 6] = h6;
    hung[at + 7] = h7;
    hung[at + 8] = h8;
    hung[at + 9] = h9;
    if (behind >= 0) {
      hung[behind + 4] = hung[behind + 4]! + h4;
      hung[behind + 5] = hung[behind + 5]! + h5;
      hung[behind + 6] = hung[behind + 6]! + h6;
      hung[behind + 7] = hung[behind + 7]! + h7;
      hung[behind + 8] = hung[behind + 8]! + h8;
      hung[behind + 9] = hung[behind + 9]! + h9;
    }
  }

  const total: number = hung[0]!;
  const cx: number = hung[1]! / total;
  const cy: number = hung[2]! / total;
  const cz: number = hung[3]! / total;
  const common: AutoMovieKinematicsTreeSweep.ICentre = {
    mass: anyMass ? total : 0,
    centre: { x: ox + cx, y: oy + cy, z: oz + cz },
  };
  if (demand === "centre") return { mass: null, centre: common };

  const width: number = 6 + rig.coordinates.length;
  const derivative: Float64Array | null = full ? new Float64Array(3 * width) : null;
  const turning: Float64Array | null = full ? new Float64Array(3 * width) : null;
  const root: Float64Array | null = inertia ? new Float64Array(9) : null;
  let vx: number = 0;
  let vy: number = 0;
  let vz: number = 0;
  let tx: number = 0;
  let ty: number = 0;
  let tz: number = 0;
  // Joint coordinates follow link order. Accumulate in the same order as
  // multiplication by the completed maps, even when both products are asked.
  const write = (freedom: number, link: number, slides: boolean, rate: number): void => {
    const column: number = freedom - 3;
    const keep: boolean = root !== null && column >= 0 && column < 3;
    if (!full && !keep && rate === 0) return;
    const at: number = stride * (rows?.[link] ?? link);
    const unit: number = slides ? 1 : RADIAN;
    const col: number = 3 * freedom;
    const a: number = freedom < 6 ? Number(freedom === 3) : turns[col]!;
    const b: number = freedom < 6 ? Number(freedom === 4) : turns[col + 1]!;
    const c: number = freedom < 6 ? Number(freedom === 5) : turns[col + 2]!;
    const u: number = freedom < 6 ? Number(freedom === 0) : shifts[col]!;
    const v: number = freedom < 6 ? Number(freedom === 1) : shifts[col + 1]!;
    const w: number = freedom < 6 ? Number(freedom === 2) : shifts[col + 2]!;
    const m: number = hung[at]!;
    const rx: number = hung[at + 1]!;
    const ry: number = hung[at + 2]!;
    const rz: number = hung[at + 3]!;
    const px: number = m * u + b * rz - c * ry;
    const py: number = m * v + c * rx - a * rz;
    const pz: number = m * w + a * ry - b * rx;
    if (full || rate !== 0) {
      const dx: number = (unit * px) / total;
      const dy: number = (unit * py) / total;
      const dz: number = (unit * pz) / total;
      if (derivative !== null) {
        derivative[freedom] = dx;
        derivative[width + freedom] = dy;
        derivative[2 * width + freedom] = dz;
      }
      if (rate !== 0) {
        vx += dx * rate;
        vy += dy * rate;
        vz += dz * rate;
      }
    }
    if (!anyMass) return;
    const xx: number = tensors ? hung[at + 4]! : 0;
    const yy: number = tensors ? hung[at + 5]! : 0;
    const zz: number = tensors ? hung[at + 6]! : 0;
    const yz: number = tensors ? hung[at + 7]! : 0;
    const zx: number = tensors ? hung[at + 8]! : 0;
    const xy: number = tensors ? hung[at + 9]! : 0;
    const x: number = unit * (xx * a + xy * b + zx * c + ry * w - rz * v - cy * pz + cz * py);
    const y: number = unit * (xy * a + yy * b + yz * c + rz * u - rx * w - cz * px + cx * pz);
    const z: number = unit * (zx * a + yz * b + zz * c + rx * v - ry * u - cx * py + cy * px);
    if (turning !== null) {
      turning[freedom] = x;
      turning[width + freedom] = y;
      turning[2 * width + freedom] = z;
    }
    if (root !== null && keep) {
      root[column] = x;
      root[3 + column] = y;
      root[6 + column] = z;
    }
    if (action && rate !== 0) {
      tx += x * rate;
      ty += y * rate;
      tz += z * rate;
    }
  };
  const linear = pose?.velocity?.linear;
  if (full || action) {
    write(0, 0, true, linear?.x ?? 0);
    write(1, 0, true, linear?.y ?? 0);
    write(2, 0, true, linear?.z ?? 0);
  }
  write(3, 0, false, angular?.x ?? 0);
  write(4, 0, false, angular?.y ?? 0);
  write(5, 0, false, angular?.z ?? 0);
  if (full || (action && rates !== null)) {
    for (let index: number = 0; index < rig.coordinates.length; ++index) {
      const { link, motion } = rig.coordinates[index]!;
      if (link >= 0 && hangs[link]) write(6 + index, link, motion === "slide", rates?.[index] ?? 0);
    }
  }
  const velocity = { x: vx, y: vy, z: vz };
  if (derivative && turning)
    return { mass: { ...common, velocity: pose ? velocity : null, derivative, turning } };
  return {
    mass: null,
    ...(root && { inertia: { ...common, turning: root } }),
    ...(action && { action: { ...common, velocity, turning: { x: tx, y: ty, z: tz } } }),
  };
}

import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { FINITE_MASS_BUFFERS } from "./FINITE_MASS_BUFFERS";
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
 * @param rates The rate of each freedom, in its own unit, or `null` where nobody asks how
 *   fast the centre moves.
 */
export function sweepMass(
  rig: IAutoMovieResolvedRig,
  { frames, turns, shifts, parted }: ISweptLinks,
  masses: readonly IAutoMovieRigMass[],
  rates: Float64Array | null,
): AutoMovieKinematicsTreeSweep.IMass {
  // Whether each link still hangs on the root. A parent stands before its children.
  const linkCount: number = rig.links.length;
  const hasParted: boolean = parted.size > 0;
  const hangs: Uint8Array = new Uint8Array(linkCount);
  let anyMass: boolean = false;
  for (let link: number = 0; link < linkCount; ++link) {
    const ok: boolean =
      (!hasParted || !parted.has(link)) &&
      (link === 0 || hangs[rig.links[link]!.parent] === 1);
    if (ok) {
      hangs[link] = 1;
      if (masses[link]!.mass !== 0) anyMass = true;
    }
  }
  if (!anyMass) {
    const even: AutoMovieKinematicsTreeSweep.IMass = sweepMass(
      rig,
      { frames, turns, shifts, velocities: null, parted },
      masses.map(() => POINT),
      rates,
    );
    const zeroTurning: Float64Array = new Float64Array(even.turning.length);
    FINITE_MASS_BUFFERS.add(zeroTurning);
    return { ...even, mass: 0, turning: zeroTurning };
  }
  const width: number = 6 + rig.coordinates.length;
  const w2: number = 2 * width;
  // Mass, first moment x y z, and inertia xx yy zz yz zx xy of what hangs on each link.
  const hung: Float64Array = new Float64Array(10 * masses.length);
  const ox: number = frames[0]!;
  const oy: number = frames[1]!;
  const oz: number = frames[2]!;
  for (let link: number = masses.length - 1; link >= 0; --link) {
    const { mass, centre, moments, products } = masses[link]!;
    const at: number = 10 * link;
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

    const h0: number = hung[at]! + mass;
    const h1: number = hung[at + 1]! + mass * x;
    const h2: number = hung[at + 2]! + mass * y;
    const h3: number = hung[at + 3]! + mass * z;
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
    hung[at] = h0;
    hung[at + 1] = h1;
    hung[at + 2] = h2;
    hung[at + 3] = h3;
    hung[at + 4] = h4;
    hung[at + 5] = h5;
    hung[at + 6] = h6;
    hung[at + 7] = h7;
    hung[at + 8] = h8;
    hung[at + 9] = h9;
    if (link > 0 && (!hasParted || !parted.has(link))) {
      const behind: number = 10 * rig.links[link]!.parent;
      hung[behind] = hung[behind]! + h0;
      hung[behind + 1] = hung[behind + 1]! + h1;
      hung[behind + 2] = hung[behind + 2]! + h2;
      hung[behind + 3] = hung[behind + 3]! + h3;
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
  const derivative: Float64Array = new Float64Array(3 * width);
  const turning: Float64Array = new Float64Array(3 * width);
  let derivFinite: boolean = Number.isFinite(total);
  let turningFinite: boolean = true;
  const write = (freedom: number, link: number, slides: boolean): void => {
    const at: number = 10 * link;
    const unit: number = slides ? 1 : RADIAN;
    const col: number = 3 * freedom;
    const a: number = turns[col]!;
    const b: number = turns[col + 1]!;
    const c: number = turns[col + 2]!;
    const u: number = shifts[col]!;
    const v: number = shifts[col + 1]!;
    const w: number = shifts[col + 2]!;
    const m: number = hung[at]!;
    const rx: number = hung[at + 1]!;
    const ry: number = hung[at + 2]!;
    const rz: number = hung[at + 3]!;
    const xx: number = hung[at + 4]!;
    const yy: number = hung[at + 5]!;
    const zz: number = hung[at + 6]!;
    const yz: number = hung[at + 7]!;
    const zx: number = hung[at + 8]!;
    const xy: number = hung[at + 9]!;
    const px: number = m * u + b * rz - c * ry;
    const py: number = m * v + c * rx - a * rz;
    const pz: number = m * w + a * ry - b * rx;
    const dx: number = (unit * px) / total;
    const dy: number = (unit * py) / total;
    const dz: number = (unit * pz) / total;
    derivative[freedom] = dx;
    derivative[width + freedom] = dy;
    derivative[w2 + freedom] = dz;
    if (derivFinite && !(Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(dz)))
      derivFinite = false;
    const tx: number =
      unit * (xx * a + xy * b + zx * c + ry * w - rz * v - cy * pz + cz * py);
    const ty: number =
      unit * (xy * a + yy * b + yz * c + rz * u - rx * w - cz * px + cx * pz);
    const tz: number =
      unit * (zx * a + yz * b + zz * c + rx * v - ry * u - cx * py + cy * px);
    turning[freedom] = tx;
    turning[width + freedom] = ty;
    turning[w2 + freedom] = tz;
    if (turningFinite && !(Number.isFinite(tx) && Number.isFinite(ty) && Number.isFinite(tz)))
      turningFinite = false;
  };
  for (let freedom: number = 0; freedom < 6; ++freedom)
    write(freedom, 0, freedom < 3);
  const rigCoords = rig.coordinates;
  for (let link: number = 0; link < linkCount; ++link) {
    if (hangs[link] === 0) continue;
    const { first, count } = rig.links[link]!;
    const end: number = first + count;
    for (let index: number = first; index < end; ++index)
      write(6 + index, link, rigCoords[index]!.motion === "slide");
  }
  if (derivFinite) FINITE_MASS_BUFFERS.add(derivative);
  if (turningFinite) FINITE_MASS_BUFFERS.add(turning);
  let velocity: AutoMovieKinematicsTreeSweep.IMass["velocity"] = null;
  if (rates !== null) {
    let vx: number = 0;
    let vy: number = 0;
    let vz: number = 0;
    for (let freedom: number = 0; freedom < rates.length; ++freedom) {
      const rate: number = rates[freedom]!;
      if (rate === 0) continue;
      vx += derivative[freedom]! * rate;
      vy += derivative[width + freedom]! * rate;
      vz += derivative[w2 + freedom]! * rate;
    }
    velocity = { x: vx, y: vy, z: vz };
  }
  return {
    mass: total,
    centre: { x: ox + cx, y: oy + cy, z: oz + cz },
    velocity,
    derivative,
    turning,
  };
}

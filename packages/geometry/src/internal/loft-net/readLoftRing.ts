/** Two directions within which a vertex moves, each with a length of one and square to the other. */
type Vector = readonly [number, number, number];

/**
 * Read how far the faces round a vertex are from even ones, with the slope and the bend of
 * that over a step of the vertex.
 *
 * Each face tells the square of the inverse of its mean ratio, one for an even face. The square lets the
 * worst face count the most, for an even mean can leave one face thin. The area counts along
 * the mean normal of the corners, so a turned face has one below zero. In its place stands
 * `(a + sqrt(round² + a²)) / 2`, which is above zero everywhere, close to the area of a face
 * that is open, and the smaller the farther a face is turned over. So the sum has a slope that
 * opens a turned face also where no step opens all faces at once.
 *
 * @param at The vertex.
 * @param axes Directions of the step. Without them the sum alone is read.
 * @param sides Two vertices for each face, in the turning of the face.
 * @param facing What `faceLoftRing` tells of the faces.
 * @param round Area over which the bound at zero is rounded off.
 * @returns The sum, its slope along both axes, and its bend: along the first, across, and along the second.
 * @reference [Escobar et al. 2003](https://doi.org/10.1016/S0045-7825(03)00299-8): untangling and smoothing by one regularized measure. [Garanzha et al. 2021](https://doi.org/10.1145/3450626.3459847) for the same bound.
 */
export function readLoftRing({ positions, facing, at: [x, y, z], axes, sides, round }: {
  readonly positions: Float64Array;
  readonly facing: Float64Array;
  readonly at: Vector;
  readonly axes?: readonly [Vector, Vector];
  readonly sides: ArrayLike<number>;
  readonly round: number;
}): readonly [sum: number, slope: number, aside: number, bend: number, both: number, across: number] {
  let sum: number = 0;
  let gs: number = 0;
  let gt: number = 0;
  let ss: number = 0;
  let st: number = 0;
  let tt: number = 0;
  const round2: number = round * round;
  const s = axes?.[0];
  const t = axes?.[1];
  const sx: number = s ? s[0] : 0;
  const sy: number = s ? s[1] : 0;
  const sz: number = s ? s[2] : 0;
  const tx: number = t ? t[0] : 0;
  const ty: number = t ? t[1] : 0;
  const tz: number = t ? t[2] : 0;
  for (let i: number = 0, k: number = 0; i < sides.length; i += 2, k += 3) {
    const b: number = 3 * sides[i]!;
    const c: number = 3 * sides[i + 1]!;
    const nx: number = facing[k]!;
    const ny: number = facing[k + 1]!;
    const nz: number = facing[k + 2]!;
    const px: number = positions[b]! - x;
    const py: number = positions[b + 1]! - y;
    const pz: number = positions[b + 2]! - z;
    const qx: number = positions[c]! - x;
    const qy: number = positions[c + 1]! - y;
    const qz: number = positions[c + 2]! - z;
    const ex: number = px - qx;
    const ey: number = py - qy;
    const ez: number = pz - qz;
    const area: number = nx * (py * qz - pz * qy) + ny * (pz * qx - px * qz) + nz * (px * qy - py * qx);
    const edges: number = px * px + py * py + pz * pz + qx * qx + qy * qy + qz * qz + ex * ex + ey * ey + ez * ez;
    const root: number = Math.sqrt(round2 + area * area);
    // Far below zero both terms cancel, and the quotient keeps the digits.
    const held: number = area < 0 ? round2 / (2 * (root - area)) : (area + root) / 2;
    const form: number = edges / (EVEN * held);
    sum += form * form;
    if (!axes) continue;
    // The area is linear in the vertex, and the squares of the edges bend evenly.
    const ax: number = ey * nz - ez * ny;
    const ay: number = ez * nx - ex * nz;
    const az: number = ex * ny - ey * nx;
    const lx: number = -2 * (px + qx);
    const ly: number = -2 * (py + qy);
    const lz: number = -2 * (pz + qz);
    const speed: number = root > 0 ? held / root : 1;
    const bend: number = root > 0 ? round2 / (2 * root * root * root) : 0;
    const as: number = ax * sx + ay * sy + az * sz;
    const at2: number = ax * tx + ay * ty + az * tz;
    const ls: number = lx * sx + ly * sy + lz * sz;
    const lt: number = lx * tx + ly * ty + lz * tz;
    const first: number = speed / held;
    const second: number = bend / held;
    const curve: number = edges * (2 * first * first - second);
    // The slope of the inverse mean ratio itself, from which that of its square follows.
    const scale: number = 1 / (EVEN * held);
    const ds: number = scale * (ls - edges * first * as);
    const dt: number = scale * (lt - edges * first * at2);
    gs += 2 * form * ds;
    gt += 2 * form * dt;
    ss += 2 * (ds * ds + form * scale * (4 - 2 * first * ls * as + curve * as * as));
    st += 2 * (ds * dt + form * scale * (-first * (ls * at2 + lt * as) + curve * as * at2));
    tt += 2 * (dt * dt + form * scale * (4 - 2 * first * lt * at2 + curve * at2 * at2));
  }
  return [sum, gs, gt, ss, st, tt];
}

/** Squares of the edges of an even triangle over its area. */
const EVEN: number = 4 * Math.sqrt(3);

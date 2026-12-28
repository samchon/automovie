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
  let [sum, gs, gt, ss, st, tt] = [0, 0, 0, 0, 0, 0];
  for (let i: number = 0; i < sides.length; i += 2) {
    const [b, c, k]: [number, number, number] = [3 * sides[i]!, 3 * sides[i + 1]!, 3 * i / 2];
    const [nx, ny, nz] = [facing[k]!, facing[k + 1]!, facing[k + 2]!];
    const [px, py, pz] = [positions[b]! - x, positions[b + 1]! - y, positions[b + 2]! - z];
    const [qx, qy, qz] = [positions[c]! - x, positions[c + 1]! - y, positions[c + 2]! - z];
    const [ex, ey, ez] = [px - qx, py - qy, pz - qz];
    const area: number = nx * (py * qz - pz * qy) + ny * (pz * qx - px * qz) + nz * (px * qy - py * qx);
    const edges: number = px * px + py * py + pz * pz + qx * qx + qy * qy + qz * qz + ex * ex + ey * ey + ez * ez;
    const root: number = Math.sqrt(round * round + area * area);
    // Far below zero both terms cancel, and the quotient keeps the digits.
    const held: number = area < 0 ? round * round / (2 * (root - area)) : (area + root) / 2;
    const form: number = edges / (EVEN * held);
    sum += form * form;
    if (!axes) continue;
    const [s, t] = axes;
    // The area is linear in the vertex, and the squares of the edges bend evenly.
    const [ax, ay, az] = [ey * nz - ez * ny, ez * nx - ex * nz, ex * ny - ey * nx];
    const [lx, ly, lz] = [-2 * (px + qx), -2 * (py + qy), -2 * (pz + qz)];
    const speed: number = root > 0 ? held / root : 1;
    const bend: number = root > 0 ? round * round / (2 * root * root * root) : 0;
    const [as, at2] = [ax * s[0] + ay * s[1] + az * s[2], ax * t[0] + ay * t[1] + az * t[2]];
    const [ls, lt] = [lx * s[0] + ly * s[1] + lz * s[2], lx * t[0] + ly * t[1] + lz * t[2]];
    const [first, second] = [speed / held, bend / held];
    const curve: number = edges * (2 * first * first - second);
    // The slope of the inverse mean ratio itself, from which that of its square follows.
    const scale: number = 1 / (EVEN * held);
    const [ds, dt] = [scale * (ls - edges * first * as), scale * (lt - edges * first * at2)];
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

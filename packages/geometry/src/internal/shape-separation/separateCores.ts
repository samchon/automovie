import type { ISeparation } from "./ISeparation";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { SAME_DIRECTION } from "./SAME_DIRECTION";
import { boundSphereSeparation } from "./boundSphereSeparation";
import { centreSharedFeature } from "./centreSharedFeature";
import { searchCores } from "./searchCores";
import { separateRoundCores } from "./separateRoundCores";

/**
 * Read the signed separation of two placed cores.
 *
 * The hulls are searched first. A disc is searched as a polygon around it, from whose
 * answer {@link separateRoundCores} goes on to that of the disc itself. The radii apply after,
 * as in Coal (`coal-library/coal@dfe836c3e2`, BSD-3-Clause,
 * `include/coal/narrowphase/narrowphase.h:440-834`).
 *
 * @reference [Coal](https://github.com/coal-library/coal): the radii applied after the
 * search of the cores
 * @param placedA Seven numbers a bone: the world place, then the quaternion.
 * @param atA First number of A's bone.
 * @param within Give up once the pair is proven at least this far apart.
 * @param out Receives the separation. Null only asks whether the pair is closer
 *   than `within`, which the first proof answers.
 * @param met Whether the pair overlapped where it was read before. It changes the cost and
 *   not the answer.
 * @returns Whether the pair is closer than `within`.
 */
export function separateCores(
  a: ISeparationCore,
  placedA: Float64Array,
  atA: number,
  b: ISeparationCore,
  placedB: Float64Array,
  atB: number,
  within: number,
  work: ISeparationWorkspace,
  out: ISeparation | null,
  met: boolean = false,
): boolean {
  const round: boolean = a.disc !== null || b.disc !== null;
  if (!round && a.count === 1 && b.count === 1) {
    const { sphere, found } = work;
    boundSphereSeparation(
      placedA, atA, placedB, atB, a.vertices, 0, b.vertices, 0,
      a.radius, b.radius, sphere, undefined, out === null ? undefined : found,
    );
    // The lower endpoint is the greatest binary64 value no larger than
    // the gap. Comparing it with a binary64 limit preserves strict ties.
    if (sphere.near >= within) return false;
    if (out === null) return true;
    const { normal, pointA, pointB } = out;
    out.distance = sphere.distance;
    normal.x = found[0]!;
    normal.y = found[1]!;
    normal.z = found[2]!;
    pointA.x = found[4]! + a.radius * normal.x;
    pointA.y = found[5]! + a.radius * normal.y;
    pointA.z = found[6]! + a.radius * normal.z;
    pointB.x = pointA.x + sphere.distance * normal.x;
    pointB.y = pointA.y + sphere.distance * normal.y;
    pointB.z = pointA.z + sphere.distance * normal.z;
    out.only = found[3] !== 0;
    return true;
  }
  const hullA: ISeparationCore = a.disc === null ? a : a.disc.outer;
  const hullB: ISeparationCore = b.disc === null ? b : b.disc.outer;
  const margin: number = (a.disc === null ? 0 : a.disc.margin) +
    (b.disc === null ? 0 : b.disc.margin);
  const slack: number = searchCores(
    hullA,
    placedA,
    atA,
    hullB,
    placedB,
    atB,
    within,
    work,
    out === null && !round,
    margin,
    met,
  );
  if (slack < 0) return false;
  const { found, shared, ways } = work;
  let several: boolean = false;
  if (round) {
    several = separateRoundCores(a, b, work, margin);
    if (found[3]! - a.radius - b.radius >= within) return false;
  }
  if (out === null) return true;
  const level: number = Math.max(a.tolerance, b.tolerance);
  if (!round && found[3]! <= level) {
    // Two points or lines in each other can be parted along the normal and against it.
    several = a.faces.length === 0 && b.faces.length === 0;
    for (let i: number = 0; i < ways.length; i += 4)
      if (
        ways[i]! >= found[3]! - level &&
        ways[i +
        1]! * found[0]! + ways[i +
        2]! * found[1]! + ways[i +
        3]! * found[2]! < SAME_DIRECTION
      )
        several = true;
  }
  shared[0] = 0;
  shared[1] = 1;
  if (round || (a.count > 1 &&
    b.count > 1))
    centreSharedFeature(a, b, work, round ? level : slack, !round);
  const distance: number = found[3]! - a.radius - b.radius;
  // The conjugate of A's attitude.
  const ax: number = -placedA[atA +
    3]!, ay: number = -placedA[atA +
    4]!, az: number = -placedA[atA +
    5]!, aw: number = placedA[atA +
    6]!;

  // Back to the world, on the surfaces.
  const nx: number = found[0]!, ny: number = found[1]!, nz: number = found[2]!;
  const ix: number = found[4]! +
    a.radius * nx, iy: number = found[5]! +
    a.radius * ny, iz: number = found[6]! +
    a.radius * nz;
  const jx: number = -2 *
    (ay * iz -
    az * iy), jy: number = -2 *
    (az * ix -
    ax * iz), jz: number = -2 *
    (ax * iy -
    ay * ix);
  const kx: number = -2 *
    (ay * nz -
    az * ny), ky: number = -2 *
    (az * nx -
    ax * nz), kz: number = -2 *
    (ax * ny -
    ay * nx);
  const { normal, pointA, pointB } = out;
  out.distance = distance;
  normal.x = nx + aw * kx - (ay * kz - az * ky);
  normal.y = ny + aw * ky - (az * kx - ax * kz);
  normal.z = nz + aw * kz - (ax * ky - ay * kx);
  pointA.x = placedA[atA]! + ix + aw * jx - (ay * jz - az * jy);
  pointA.y = placedA[atA + 1]! + iy + aw * jy - (az * jx - ax * jz);
  pointA.z = placedA[atA + 2]! + iz + aw * jz - (ax * jy - ay * jx);
  pointB.x = pointA.x + distance * normal.x;
  pointB.y = pointA.y + distance * normal.y;
  pointB.z = pointA.z + distance * normal.z;
  out.only = shared[0] === 0 && !several;
  return true;
}

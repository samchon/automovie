import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { SolverRefusal } from "../refusal/SolverRefusal";
import { turnPlaced } from "../surface-gap/turnPlaced";
import type { ISeparation } from "./ISeparation";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { SAME_DIRECTION } from "./SAME_DIRECTION";
import { SEPARATION_SHARE } from "./SEPARATION_SHARE";
import { boundSphereSeparation } from "./boundSphereSeparation";
import { centreSharedFeature } from "./centreSharedFeature";
import { projectSphereCore } from "./projectSphereCore";
import { rebaseSeparation } from "./rebaseSeparation";
import { refineCoreGap } from "./refineCoreGap";
import { roundSeparationGrid } from "./roundSeparationGrid";
import { searchCores } from "./searchCores";
import { separateRoundCores } from "./separateRoundCores";

// Outside this range the fourth powers in the simplex tests may leave
// normal binary64 even if the final gap is representable.
const SMALL = powerOfTwo(-250);
const LARGE = powerOfTwo(250);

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
 * @param rank Resolve an admitted polyhedral gap with witnesses to binary64
 *   rounding, for a distance reading or to rank competing witnesses. Otherwise
 *   the search may return a wider interval. When `work.certified` is false,
 *   allow `work.under` below and `work.over` above the reported distance.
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
  rank: boolean = false,
): boolean {
  work.certified = false;
  work.over = 0;
  work.under = 0;
  work.exact = undefined;
  const round: boolean = a.disc !== null || b.disc !== null;
  if (!round && a.count === 1 && b.count === 1) {
    work.certified = true;
    const { sphere, found } = work;
    work.exact = boundSphereSeparation(
      placedA, atA, placedB, atB, a.source ?? a.corners ?? a.vertices, 0, b.source ?? b.corners ?? b.vertices, 0,
      a.radius, b.radius, sphere, undefined, out === null ? undefined : found,
      a.origin, b.origin, within, a.turns, b.turns, out?.midpoint,
    );
    return deliver();
  }
  const mixed: boolean = !round && (a.count === 1 || b.count === 1);
  // Contact readers need both supports in the original world frame even
  // when the rounded displacement between the two frames overflows.
  if (!round && out && (out.midpoint || (rank && within === Infinity))) {
    if (mixed && project()) return deliver();
    return contact(a, placedA, atA, b, placedB, atB);
  }
  // Rebasing improves the search, but its rounded displacement must
  // never replace the original placements in a contact comparison.
  const originalA = a, originalB = b, first = placedA, second = placedB, indexA = atA, indexB = atB;
  const restore = !mixed && placedA !== work.rebased && (a.local || b.local ||
    needsShift(a.translationError) || needsShift(b.translationError))
    ? rebaseSeparation(a, placedA, atA, b, placedB, atB, work.rebased)
    : undefined;
  if (restore) {
    a = a.local ?? a;
    b = b.local ?? b;
    placedB = work.rebased;
    placedA = placedB;
    atA = 0;
    atB = 7;
  }
  const level: number = Math.max(a.tolerance, b.tolerance);
  const size: number = a.reach + b.reach +
    Math.abs(placedA[atA]!) + Math.abs(placedA[atA + 1]!) + Math.abs(placedA[atA + 2]!) +
    Math.abs(placedB[atB]!) + Math.abs(placedB[atB + 1]!) + Math.abs(placedB[atB + 2]!) +
    Math.abs(a.centre[0]!) + Math.abs(a.centre[1]!) + Math.abs(a.centre[2]!) +
    Math.abs(b.centre[0]!) + Math.abs(b.centre[1]!) + Math.abs(b.centre[2]!);
  // Each frame applies two cross products and a translation. Allow
  // 64 roundings for each frame, including gradual underflow. The solids'
  // own turns and a translation left in two parts were rounded before.
  const error: number = 128 * (Number.EPSILON * size + Number.MIN_VALUE) +
    (a.turnError ?? 0) + (b.turnError ?? 0) +
    (restore ? 0 : lowPart(a.translationError) + lowPart(b.translationError));
  let allowance: number = 0;
  let refine: boolean = false;
  if (!round) {
    allowance = error + level;
    // If frame rounding can move a witness by the smaller body's
    // tolerance, the rounded supports cannot even seed a safe rejection.
    refine = mixed && (size < SMALL || size > LARGE || error >= SEPARATION_SHARE * Math.min(a.reach, b.reach));
    if (refine && project()) return deliver();
    // An unrepresentable relative translation or simplex product invalidates
    // the floating support search, even before its first cutoff decision.
    if (!(size >= SMALL && size <= LARGE))
      return contact(originalA, first, indexA, originalB, second, indexB);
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
    within + allowance,
    work,
    out === null && !round && within === Infinity,
    margin,
    met,
  );
  if (slack < 0) return false;
  const { found, shared, ways } = work;
  // The climb over a disc keeps to the ways that its polygon leaves within the margin.
  work.under += error;
  work.over += error + (round ? margin + level : 0);
  if (!(size >= SMALL && size <= LARGE)) {
    work.over = Infinity;
    work.under = Infinity;
  }
  let refined: number | undefined;
  let axial: ReturnType<typeof refineCoreGap>["axial"];
  let redirected = false;
  if (!round && (out !== null || within < Infinity)) {
    const gap: number = found[3]! - a.radius - b.radius;
    const uncertain = rank || Math.abs(gap - within) <= Math.max(allowance, work.under, work.over) ||
      Math.abs(gap) <= allowance;
    if (mixed && !refine && (uncertain || Math.abs(found[3]!) <= allowance) && project())
      return deliver();
    if (rank && out) return contact(originalA, first, indexA, originalB, second, indexB);
    if (uncertain && (!mixed || rank)) {
      const grid = refineCoreGap(originalA, first, indexA, originalB, second, indexB);
      axial = grid.axial;
      roundSeparationGrid(grid, work.sphere, within);
      work.certified = true;
      work.over = 0;
      work.under = 0;
      if (work.sphere.near !== work.sphere.far) work.exact = grid;
      if (work.sphere.near >= within) return false;
      refined = work.sphere.distance;
      if (out && grid.direction) {
        // A rounded tangent may have picked a different face. Seed
        // feature clipping from the support of the resolved direction.
        const size = grid.direction.reduce((best, v) => {
          const magnitude = v < 0n ? -v : v;
          return magnitude > best ? magnitude : best;
        }, 0n);
        const direction = grid.direction.map((v) => (v < 0n ? -1 : 1) * roundDyadicQuotient(
          { significand: v < 0n ? -v : v, exponent: 0 }, { significand: size, exponent: 0 },
        ));
        const length = hypotBinary64(direction[0]!, direction[1]!, direction[2]!);
        turnPlaced(placedA, atA, -1, direction[0]! / length, direction[1]! / length, direction[2]! / length, found);
        let high = -Infinity;
        for (let i = 0; i < 3 * a.count; i += 3) {
          const support = found[0]! * a.vertices[i]! + found[1]! * a.vertices[i + 1]! + found[2]! * a.vertices[i + 2]!;
          if (support <= high) continue;
          high = support;
          found[4] = a.vertices[i]!;
          found[5] = a.vertices[i + 1]!;
          found[6] = a.vertices[i + 2]!;
        }
        redirected = true;
      }
    } else if (gap >= within) return false;
  }
  let several: boolean = false;
  if (round) {
    several = separateRoundCores(a, b, work, margin);
    if (found[3]! - a.radius - b.radius >= within) return false;
  }
  if (out === null) return true;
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
    centreSharedFeature(a, b, work, round ? level : slack, !round && !redirected);
  const distance: number = refined ?? (found[3]! - a.radius - b.radius);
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
  const offsetX = ix + aw * jx - (ay * jz - az * jy);
  const offsetY = iy + aw * jy - (az * jx - ax * jz);
  const offsetZ = iz + aw * jz - (ax * jy - ay * jx);
  pointA.x = placedA[atA]! + offsetX;
  pointA.y = placedA[atA + 1]! + offsetY;
  pointA.z = placedA[atA + 2]! + offsetZ;
  if (out.midpoint) {
    const half: number = distance / 2;
    out.midpoint.x = placedA[atA]! + (offsetX + half * normal.x);
    out.midpoint.y = placedA[atA + 1]! + (offsetY + half * normal.y);
    out.midpoint.z = placedA[atA + 2]! + (offsetZ + half * normal.z);
  }
  if (mixed && found[3]! > level) {
    // The segment or simplex supplied the support in B's own frame.
    const x: number = found[7]!, y: number = found[8]!, z: number = found[9]!;
    const bx: number = placedB[atB + 3]!, by: number = placedB[atB + 4]!;
    const bz: number = placedB[atB + 5]!, bw: number = placedB[atB + 6]!;
    const u: number = 2 * (by * z - bz * y);
    const v: number = 2 * (bz * x - bx * z);
    const w: number = 2 * (bx * y - by * x);
    pointB.x = placedB[atB]! + (x + bw * u + by * w - bz * v - b.radius * normal.x);
    pointB.y = placedB[atB + 1]! + (y + bw * v + bz * u - bx * w - b.radius * normal.y);
    pointB.z = placedB[atB + 2]! + (z + bw * w + bx * v - by * u - b.radius * normal.z);
  } else {
    // Add the common translation last for each witness. A rounded world
    // point can already have lost more than the entire surface gap.
    pointB.x = placedA[atA]! + (offsetX + distance * normal.x);
    pointB.y = placedA[atA + 1]! + (offsetY + distance * normal.y);
    pointB.z = placedA[atA + 2]! + (offsetZ + distance * normal.z);
  }
  work.several = several;
  out.only = shared[0] === 0 && !several;
  if (restore) restore(out);
  if (axial) {
    pointA[axial.axis] = axial.first;
    pointB[axial.axis] = axial.second;
    if (out.midpoint) out.midpoint[axial.axis] = axial.middle;
  }
  return true;

  // A translated mesh can have lost more than the width of its near
  // features. The relative frames already include both corrections.
  function needsShift(error: Float64Array | undefined): boolean {
    return lowPart(error) > Math.max(a.tolerance, b.tolerance);
  }

  /** Metres that a composed translation keeps beside its rounded sum. */
  function lowPart(error: Float64Array | undefined): number {
    return error === undefined ? 0 : Math.abs(error[0]!) + Math.abs(error[1]!) + Math.abs(error[2]!);
  }

  function contact(
    left: ISeparationCore, firstFrame: Float64Array, i: number,
    right: ISeparationCore, secondFrame: Float64Array, j: number,
  ): boolean {
    const answer = refineCoreGap(left, firstFrame, i, right, secondFrame, j, out !== null);
    if (out && answer.grid.length !== 9)
      throw new SolverRefusal("stalled", "The exact supporting features have no common contact witness.");
    work.certified = true;
    work.over = 0;
    work.under = 0;
    roundSeparationGrid(answer, work.sphere, within, out ? work.found : undefined, out?.midpoint);
    if (work.sphere.near !== work.sphere.far) work.exact = answer;
    return deliver();
  }

  function project(): boolean {
    const answer = a.count === 1
      ? projectSphereCore(b, placedB, atB, a, placedA, atA, true)
      : projectSphereCore(a, placedA, atA, b, placedB, atB, false);
    if (!answer) return false;
    work.certified = true;
    work.over = 0;
    work.under = 0;
    roundSeparationGrid(answer, work.sphere, within, out === null ? undefined : work.found, out?.midpoint);
    if (work.sphere.near !== work.sphere.far) work.exact = answer;
    return true;
  }

  function deliver(): boolean {
    const { sphere, found } = work;
    // The lower endpoint is the greatest binary64 value no larger than
    // the gap. Comparing it with a binary64 limit preserves strict ties.
    if (sphere.near >= within) return false;
    if (out === null) return true;
    const { normal, pointA, pointB } = out;
    work.shared[0] = 0;
    work.shared[1] = 1;
    out.distance = sphere.distance;
    normal.x = found[0]!;
    normal.y = found[1]!;
    normal.z = found[2]!;
    pointA.x = found[4]!;
    pointA.y = found[5]!;
    pointA.z = found[6]!;
    pointB.x = found[7]!;
    pointB.y = found[8]!;
    pointB.z = found[9]!;
    out.only = found[3] !== 0;
    work.several = !out.only;
    return true;
  }
}

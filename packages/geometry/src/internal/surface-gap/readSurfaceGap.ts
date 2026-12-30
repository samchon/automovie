import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { multiply } from "../rotation/quaternion/multiply";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { projectSphereCore } from "../shape-separation/projectSphereCore";
import { roundSeparationGrid } from "../shape-separation/roundSeparationGrid";
import { separateCores } from "../shape-separation/separateCores";
import { sphereSeparationGrid } from "../shape-separation/sphereSeparationGrid";
import type { ISurfaceGap } from "./ISurfaceGap";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { copySeparation } from "./copySeparation";
import { fillSurfaceGapTriangle } from "./fillSurfaceGapTriangle";
import { findNearestSurfaces } from "./findNearestSurfaces";
import { gatherNearestSurfaces } from "./gatherNearestSurfaces";
import { holdsSurface } from "./holdsSurface";
import { partSurfaces } from "./partSurfaces";
import { relatePlaced } from "./relatePlaced";

/**
 * Read the gap between two placed surfaces of any kind: above 0 their distance, below 0 the length
 * of a shift that parts them, with the place on each surface and the unit normal from A to B.
 *
 * While both move the gap changes by `normal · (v_b(at b) − v_a(at a))`. Where several places are as
 * near with one normal, the middle of all of them stands for them. The answer depends on the two places
 * alone, and on no reading before.
 *
 * @param placeA Place of A's frame in a common frame, with a unit quaternion.
 * @param within Give up once they are known to be at least this far apart.
 * @param work Made by `createSurfaceGapWorkspace` for these two among others.
 * @param out Receives the reading.
 * @returns Whether they are nearer than `within`. Only then is `out` written.
 */
export function readSurfaceGap(
  first: ISurfaceGapBody,
  placeA: IAutoMovieRigidTransform,
  second: ISurfaceGapBody,
  placeB: IAutoMovieRigidTransform,
  within: number,
  work: ISurfaceGapWorkspace,
  out: ISurfaceGap,
): boolean {
  const a = first.local ?? first, b = second.local ?? second;
  place(placeA, first.frame, 0);
  place(placeB, second.frame, 7);
  // A single open triangle is itself convex. Its signed support already
  // gives the shortest exit, including at exact tangency.
  if (single(a) && single(b)) {
    if (!separateCores(core(a, 0), work.placed, 0, core(b, 1), work.placed, 7, within, work.separation, out))
      return false;
    out.least = true;
    out.spread = a.spread + b.spread;
    return true;
  }
  // A convex part must clear every triangle. Try the deepest face's
  // shift first, including cuts smaller than the iterative tolerance.
  const convexMesh = a.holds !== "ground" && b.holds !== "ground" &&
    ((a.cores === null && b.cores?.length === 1) || (b.cores === null && a.cores?.length === 1));
  const sphereMesh = convexMesh && (ball(a) || ball(b));
  // A cut has to be known however deep the caller asks.
  let distance: number = findNearestSurfaces(
    a,
    b,
    within > 0 ? within : Number.EPSILON * (a.reach + b.reach),
    work,
    convexMesh ? -Infinity : 0,
  );
  const held = (distance >= 0 || sphereMesh) && holdsSurface(a, b, work);
  if (distance < 0 || held) {
    const { staged } = work;
    if (sphereMesh || (convexMesh && distance < 0)) {
      if (distance === Infinity) distance = findNearestSurfaces(a, b, Infinity, work, -Infinity);
      const result = tryExit(held);
      if (result !== undefined) return result;
      // The trial walked both trees. Restore the original nearest pair
      // before the iterative search uses its normal and distance.
      distance = findNearestSurfaces(a, b, Infinity, work, -Infinity);
    }
    // Keep small trial shifts out of a large common translation. For
    // same-sign coordinates within a factor of two, subtraction is exact
    // (Sterbenz). Restore the two witnesses only after the solver exits.
    const { placed } = work;
    const ax = placed[0]!, ay = placed[1]!, az = placed[2]!;
    const bx = placed[7]!, by = placed[8]!, bz = placed[9]!;
    const x = common(ax, bx), y = common(ay, by), z = common(az, bz);
    placed[0] = ax - x;
    placed[1] = ay - y;
    placed[2] = az - z;
    placed[7] = bx - x;
    placed[8] = by - y;
    placed[9] = bz - z;
    try {
      partSurfaces(a, b, distance, work, staged);
    } finally {
      placed[0] = ax;
      placed[1] = ay;
      placed[2] = az;
      placed[7] = bx;
      placed[8] = by;
      placed[9] = bz;
    }
    if (!(staged.distance < within)) return false;
    copySeparation(staged, out);
    out.pointA.x += x;
    out.pointA.y += y;
    out.pointA.z += z;
    out.pointB.x += x;
    out.pointB.y += y;
    out.pointB.z += z;
    out.least = staged.least;
  } else {
    // A positive admitted gap may round up to the strict limit.
    if (!(distance < within || (work.exact && work.limit <= within))) return false;
    if (distance > 0) gatherNearestSurfaces(a, b, distance, work);
    copySeparation(work.best, out);
    out.least = true;
  }
  out.spread = a.spread + b.spread;
  return true;

  /** Try the closest face's exit. Another face may block it. */
  function tryExit(inside: boolean): boolean | undefined {
    const { staged, placed, carried, point, separation } = work;
    const side = a.cores === null ? 0 : 1;
    const wall = side === 0 ? a : b;
    const at = 7 * side;
    const error = work.translationErrors[side];
    // An empty surface search leaves its distance at the open upper limit.
    if (distance === Infinity) return undefined;
    let admitted = distance < within || (work.exact !== undefined && work.limit <= within);
    if (inside) {
      // From inside, the radius adds to the distance to the boundary.
      // Reverse the signed root before rounding either witness.
      const face = work.triangles[side]!;
      fillSurfaceGapTriangle(face, wall.corners, 9 * work.nearestFace!, null, 0);
      const projection = projectSphereCore(
        face, placed, at, (side === 0 ? b : a).cores![0]!, placed, 7 - at, side === 1,
      );
      if (!projection || projection.squared === 0n) return undefined;
      const { found, sphere } = separation;
      roundSeparationGrid({ ...projection, interior: true }, sphere, Infinity, found);
      admitted = sphere.near < within;
      staged.distance = sphere.distance;
      staged.only = found[3] !== 0;
      staged.normal.x = found[0]!;
      staged.normal.y = found[1]!;
      staged.normal.z = found[2]!;
      staged.pointA.x = found[4]!;
      staged.pointA.y = found[5]!;
      staged.pointA.z = found[6]!;
      staged.pointB.x = found[7]!;
      staged.pointB.y = found[8]!;
      staged.pointB.z = found[9]!;
    } else copySeparation(work.best, staged);
    // Move the mesh, whose placement has a low part. Adding the trial
    // to the sphere's link could lose it against a cancelling local centre.
    const shift = side === 0 ? staged.distance : -staged.distance;
    carried.set(placed);
    point.set(error);
    try {
      for (let k = 0; k < 3; ++k) {
        const step = shift * (k === 0 ? staged.normal.x : k === 1 ? staged.normal.y : staged.normal.z);
        const start = carried[at + k]!;
        placed[at + k] = start + step;
        error[k] = point[k]! + residual(start, step, placed[at + k]!);
      }
      if (findNearestSurfaces(a, b, 0, work) < 0 || holdsSurface(a, b, work)) return undefined;
    } finally {
      placed.set(carried);
      error.set(point);
      relatePlaced(placed, work.relative, work.translationErrors);
    }
    if (!admitted) return false;
    copySeparation(staged, out);
    out.least = wall.holds === "nothing";
    out.spread = a.spread + b.spread;
    return true;
  }

  function ball(body: ISurfaceGapBody): boolean {
    const core = body.cores?.[0];
    return body.cores?.length === 1 && core?.count === 1 && core.disc === null;
  }

  function single(body: ISurfaceGapBody): boolean {
    return body.cores ? body.cores.length === 1 : body.holds === "nothing" && body.corners.length === 9;
  }

  function core(body: ISurfaceGapBody, side: number): ISeparationCore {
    if (body.cores) return body.cores[0]!;
    const triangle = work.triangles[side]!;
    fillSurfaceGapTriangle(triangle, body.corners, 0, null, 0);
    return triangle;
  }

  function place(
    link: IAutoMovieRigidTransform,
    frame: IAutoMovieRigidTransform | undefined,
    at: 0 | 7,
  ): void {
    const { placed } = work;
    const shift = frame?.position;
    const rotation = frame ? multiply(link.rotation, frame.rotation) : link.rotation;
    const error = work.translationErrors[at === 0 ? 0 : 1];
    const { x, y, z, w } = link.rotation;
    // The tree needs a single frame. Its triangles retain both original
    // turns for projection and parity, including after workspace reuse.
    const side = at === 0 ? 0 : 1;
    const end = side === 0 ? 1 : work.triangles.length;
    const solid = frame?.rotation;
    if (solid && (solid.x || solid.y || solid.z)) {
      const turns = work.triangles[side]!.turns ?? new Float64Array(8);
      turns.set([solid.x, solid.y, solid.z, solid.w, x, y, z, w]);
      for (let i = side; i < end; ++i) work.triangles[i]!.turns = turns;
    } else if (work.triangles[side]!.turns) {
      for (let i = side; i < end; ++i) delete work.triangles[i]!.turns;
    }
    if (shift && (shift.x || shift.y || shift.z) && (x || y || z)) {
      // Include the link translation in the exact turn. A small axis
      // can disappear inside a cross product even before the final sum.
      placed.set([link.position.x, link.position.y, link.position.z, x, y, z, w], at);
      const offset = work.point;
      offset.set([shift.x, shift.y, shift.z]);
      const { grid, scale } = sphereSeparationGrid(placed, at, placed, at, offset, 0, offset, 0, 0, 0);
      for (let k = 0; k < 3; ++k) {
        const value = grid[3 + k]!;
        placed[at + k] = round(value, scale);
        const { significand, exponent } = decomposeFiniteBinary64(placed[at + k]!);
        const unit = Math.min(scale, exponent);
        error[k] = round((value << BigInt(scale - unit)) - (significand << BigInt(exponent - unit)), unit);
      }
    } else {
      placed[at] = link.position.x + (shift?.x ?? 0);
      placed[at + 1] = link.position.y + (shift?.y ?? 0);
      placed[at + 2] = link.position.z + (shift?.z ?? 0);
      if (shift) {
        error[0] = residual(link.position.x, shift.x, placed[at]!);
        error[1] = residual(link.position.y, shift.y, placed[at + 1]!);
        error[2] = residual(link.position.z, shift.z, placed[at + 2]!);
      } else error.fill(0);
    }
    placed[at + 3] = rotation.x;
    placed[at + 4] = rotation.y;
    placed[at + 5] = rotation.z;
    placed[at + 6] = rotation.w;
  }
}

function round(value: bigint, exponent: number): number {
  const magnitude = roundDyadicQuotient(
    { significand: value < 0n ? -value : value, exponent },
    { significand: 1n, exponent: 0 },
  );
  return value < 0n ? -magnitude : magnitude;
}

function common(a: number, b: number): number {
  return (a < 0) === (b < 0) && Math.abs(a) <= 2 * Math.abs(b) && Math.abs(b) <= 2 * Math.abs(a) ? a : 0;
}

/** FastTwoSum leaves the part of the mesh translation lost in the link sum. */
function residual(a: number, b: number, sum: number): number {
  return Math.abs(a) >= Math.abs(b) ? (a - sum) + b : (b - sum) + a;
}

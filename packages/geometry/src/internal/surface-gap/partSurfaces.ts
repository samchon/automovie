import { squareOf } from "../scalar-arithmetic/squareOf";
import { SAME_DIRECTION } from "../shape-separation/SAME_DIRECTION";
import type { ISurfaceGap } from "./ISurfaceGap";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { findNearestSurfaces } from "./findNearestSurfaces";
import { gatherNearestSurfaces } from "./gatherNearestSurfaces";
import { holdsSurface } from "./holdsSurface";
import { keepSurfaceExit } from "./keepSurfaceExit";
import { leastShift } from "./leastShift";
import { reachSurface } from "./reachSurface";
import { walkSurfaces } from "./walkSurfaces";

/**
 * Find the least shift of A that parts two surfaces which cut each other or of which one holds the
 * other, and read the gap from it.
 *
 * Every shift that is taken has been tried: the surfaces are apart there and neither holds the other. It
 * begins at the shortest ways out over the parts that cut each other. From there the nearest place gives a
 * plane that the shift may go up to, and the shortest shift behind the last such planes is tried next
 * (sequential linearization of the distance, as Schulman 2014 uses it for motion). Where that one is
 * not free the shift goes half the way toward it, until it is.
 *
 * Reads `work.placed` and leaves it as it was.
 */
export function partSurfaces(
  a: ISurfaceGapBody,
  b: ISurfaceGapBody,
  work: ISurfaceGapWorkspace,
  out: ISurfaceGap,
): void {
  const { placed, asked, best, exits, planes, shifts: [free, trial, least] } = work;
  asked.set(placed.subarray(0, 3));
  const between: number = distanceOfCentres();
  const size: number = a.reach + b.reach;
  const rest: number = REST * size;
  const still: number = STILL * size;
  listExits();
  let shortest: number = Infinity;
  let several: boolean = false;
  for (let at: number = 0; at < exits.length; at += 4) {
    if (
      !leave(Math.max(exits[at]!, 0) + rest, exits[at + 1]!, exits[at + 2]!, exits[at + 3]!)
    )
      continue;
    shorten();
    const length: number = lengthOf(free);
    const other: boolean = free[0]! * least[0]! + free[1]! * least[1]! + free[2]! * least[2]! <
      SAME_DIRECTION * length * shortest;
    if (length < shortest - LEVEL * size) several = false;
    else if (length <= shortest + LEVEL * size && other) several = true;
    if (length >= shortest) continue;
    shortest = length;
    least.set(free);
  }

  move(least);
  gatherNearestSurfaces(a, b, findNearestSurfaces(a, b, Infinity, work), work);
  const { normal: { x: nx, y: ny, z: nz }, pointA } = best;
  let [x, y, z]: [number, number, number] = [
    -least[0]! / shortest,
    -least[1]! / shortest,
    -least[2]! / shortest,
  ];
  const lean: number = nx * x + ny * y + nz * z;
  out.distance = Math.min(0, best.distance / Math.max(lean, 0.5) - shortest);
  out.only = best.only && !several;
  out.pointA.x = pointA.x - least[0]!;
  out.pointA.y = pointA.y - least[1]!;
  out.pointA.z = pointA.z - least[2]!;
  // Where one place alone holds the shift back, its normal is the direction, and freer of rounding.
  // Another place can hold it back as well, so the way along that normal is tried like every other.
  if (lean >= 1 - Math.sqrt(STILL)) {
    const way: number = out.distance - rest;
    trial[0] = way * nx;
    trial[1] = way * ny;
    trial[2] = way * nz;
    if (isFree(trial)) [x, y, z] = [nx, ny, nz];
  }
  out.normal.x = x;
  out.normal.y = y;
  out.normal.z = z;
  out.pointB.x = out.pointA.x + out.distance * x;
  out.pointB.y = out.pointA.y + out.distance * y;
  out.pointB.z = out.pointA.z + out.distance * z;
  out.least = false;
  placed.set(asked);

  /** The ways out over all parts that cut each other, over the wall that is nearest to what is held, and away from the middle. */
  function listExits(): void {
    exits.length = 0;
    const nearest: number = findNearestSurfaces(a, b, Infinity, work);
    if (nearest <= 0) {
      work.mode = "exits";
      work.limit = Number.EPSILON * (size + between);
      walkSurfaces(a, b, work, 0, 0);
    } else {
      const { x: nx, y: ny, z: nz } = best.normal;
      const wide = (body: ISurfaceGapBody, side: 0 | 1): number => reachSurface(body, side, work, nx, ny, nz) +
        reachSurface(body, side, work, -nx, -ny, -nz);
      keepSurfaceExit(
        work,
        nearest + Math.min(wide(a, 0), wide(b, 1)),
        nx,
        ny,
        nz,
      );
    }
    // Out of a ground the way is up in its own frame, and one ground leaves another only aside.
    const { relative: m } = work;
    const ground: 0 | 7 | null = b.floor !== null
      ? 7
      : a.floor !== null
        ? 0
        : null;
    let [ux, uy, uz]: [number, number, number] = [0, 1, 0];
    if (ground !== null) {
      const [qx, qy, qz, qw]: readonly [number, number, number, number] = [
        placed[ground + 3]!,
        placed[ground + 4]!,
        placed[ground + 5]!,
        placed[ground + 6]!,
      ];
      const sign: number = ground === 7 ? 1 : -1;
      [ux, uy, uz] = a.floor !== null && b.floor !== null
        ? [1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy + qw * qz), 2 * (qx * qz - qw * qy)]
        : [sign * 2 * (qx * qy - qw * qz), sign * (1 - 2 * (qx * qx + qz * qz)), sign * 2 * (qy * qz + qw * qx)];
    } else if (between > 0) {
      const [qx, qy, qz, qw]: readonly [number, number, number, number] = [
        placed[3]!,
        placed[4]!,
        placed[5]!,
        placed[6]!,
      ];
      const [bx, by, bz]: readonly [number, number, number] = [
        b.centre[0]!,
        b.centre[1]!,
        b.centre[2]!,
      ];
      // From the middle of B to that of A, turned out of A's frame.
      const dx: number = (a.centre[0]! -
        (m[0]! * bx +
        m[1]! * by +
        m[2]! * bz +
        m[9]!)) /
        between;
      const dy: number = (a.centre[1]! -
        (m[3]! * bx +
        m[4]! * by +
        m[5]! * bz +
        m[10]!)) /
        between;
      const dz: number = (a.centre[2]! -
        (m[6]! * bx +
        m[7]! * by +
        m[8]! * bz +
        m[11]!)) /
        between;
      const tx: number = 2 *
        (qy * dz -
        qz * dy), ty: number = 2 *
        (qz * dx -
        qx * dz), tz: number = 2 *
        (qx * dy -
        qy * dx);
      [ux, uy, uz] = [dx + qw * tx + qy * tz - qz * ty, dy + qw * ty + qz * tx - qx * tz, dz + qw * tz + qx * ty - qy * tx];
    }
    // Over the boxes around both this way always ends free, so it is added after the others were chosen.
    exits.push(
      reachSurface(b, 1, work, ux, uy, uz) + reachSurface(a, 0, work, -ux, -uy, -uz),
      ux,
      uy,
      uz,
    );
  }

  /** Go along a direction until A is free, twice as far each time. Returns whether it is. */
  function leave(way: number, x: number, y: number, z: number): boolean {
    if (way <= 0) return false;
    const limit: number = 4 * (size + between);
    // The limit or doubled step can overflow binary64 on extreme sizes or separations.
    for (
      let far: number = way, step: number = 0;
      far < Infinity && step < MAX_LEAVE_ITERATIONS;
      far *= 2, ++step
    ) {
      free[0] = far * x;
      free[1] = far * y;
      free[2] = far * z;
      if (isFree(free)) return true;
      if (far > limit) return false;
    }
    return false;
  }

  /** Shorten the shift in `free` as far as the surfaces let it. At the begin `work.best` belongs to it. */
  function shorten(): void {
    let count: number = 0;
    let next: number = 0;
    for (let iter: number = 0; iter < MAX_SHORTEN_ITERATIONS; ++iter) {
      const { normal: { x: nx, y: ny, z: nz }, distance } = best;
      const at: number = 4 * next;
      planes[at] = nx;
      planes[at + 1] = ny;
      planes[at + 2] = nz;
      planes[at +
        3] =
        nx * free[0]! + ny * free[1]! + nz * free[2]! + distance - rest;
      next = (next + 1) % PLANES;
      count = Math.min(PLANES, count + 1);
      // A surface that is not convex can lie behind a plane that was read elsewhere.
      for (let i: number = count - 1; i >= 0; --i)
        if (
          planes[4 *
          i]! * free[0]! + planes[4 * i +
          1]! * free[1]! + planes[4 * i +
          2]! * free[2]! >
          planes[4 * i +
          3]! + rest
        ) {
          --count;
          planes.copyWithin(4 * i, 4 * count, 4 * count + 4);
          next = count;
        }
      if (
        !leastShift(planes, count, still, trial) ||
        !(lengthOf(trial) < lengthOf(free) - still)
      )
        return;
      let freed: boolean = false;
      for (let bisect: number = 0; bisect < MAX_BISECT_ITERATIONS; ++bisect) {
        if (isFree(trial)) {
          freed = true;
          break;
        }
        let way: number = 0;
        for (let k: number = 0; k < 3; ++k) {
          way = Math.max(way, Math.abs(trial[k]! - free[k]!));
          trial[k] = (trial[k]! + free[k]!) / 2;
        }
        if (way <= still) return;
      }
      if (!freed) return;
      free.set(trial);
    }
  }

  /** Whether the surfaces are apart when A is shifted, and neither holds the other. Only then `work.best` is the nearest pair. */
  function isFree(shift: Float64Array): boolean {
    move(shift);
    return findNearestSurfaces(a, b, Infinity, work, rest / 2) > rest / 2 &&
      !holdsSurface(a, b, work);
  }
  function move(shift: Float64Array): void {
    for (let k: number = 0; k < 3; ++k) placed[k] = asked[k]! + shift[k]!;
  }
  function distanceOfCentres(): number {
    const { relative: m } = work;
    const [bx, by, bz]: readonly [number, number, number] = [
      b.centre[0]!,
      b.centre[1]!,
      b.centre[2]!,
    ];
    return Math.sqrt(squareOf(m[0]! * bx + m[1]! * by + m[2]! * bz + m[9]! - a.centre[0]!) +
      squareOf(m[3]! * bx + m[4]! * by + m[5]! * bz + m[10]! - a.centre[1]!) + squareOf(m[6]! * bx + m[7]! * by + m[8]! * bz + m[11]! - a.centre[2]!));
  }
  function lengthOf(shift: Float64Array): number {
    return Math.sqrt(
      squareOf(shift[0]!) + squareOf(shift[1]!) + squareOf(shift[2]!),
    );
  }
}
/** Share of the size at which two parted surfaces are held apart while the shift is sought, so that their normal is clear of rounding. */
const REST: number = 1e-7;
/** Share of the size below which a shift is not shortened further. */
const STILL: number = 1e-10;
/** Share of the size within which two ways out are as short. */
const LEVEL: number = 1e-8;

/** Planes that hold a shift back at once. Three fix it. */
const PLANES: number = 3;

/** Deterministic cap on sequential linearization steps in `shorten`. */
const MAX_SHORTEN_ITERATIONS: number = 128;

/** Deterministic cap on bisection halvings per shortening step. */
const MAX_BISECT_ITERATIONS: number = 64;

/** Deterministic cap on doubling steps in `leave`, spanning the full binary64 exponent range. */
const MAX_LEAVE_ITERATIONS: number = 2100;

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import type { ISeparation } from "./ISeparation";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationPlane } from "./ISeparationPlane";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { SEPARATION_SHARE } from "./SEPARATION_SHARE";
import { gatherSeparationFeature } from "./gatherSeparationFeature";
import { placeSeparationPart } from "./placeSeparationPart";
import { readPolygonMiddle } from "./readPolygonMiddle";
import { roundSeparationGrid } from "./roundSeparationGrid";
import { separationPlaneNormal } from "./separationPlaneNormal";
import { sphereSeparationGrid } from "./sphereSeparationGrid";

/**
 * Read the signed separation of a placed core from a half space.
 *
 * A flat side or edge on the plane is witnessed at its middle.
 *
 * @param placedA Seven numbers a bone: the world place, then the quaternion.
 * @param atA First number of the core's bone.
 * @param placedB Seven numbers a bone for the body of the half space.
 * @param atB First number of the bone that carries the half space.
 * @param up Rounded world unit normal of the plane.
 * @param within Give up once the pair is proven at least this far apart.
 * @param out Receives the separation, its normal pointing into the half space.
 *   Null only asks whether the pair is closer than `within`.
 * @param rank Whether the answer competes with others, so its exact gap has to order them.
 * @returns Whether the pair is closer than `within`.
 */
export function separateFromHalfSpace(
  a: ISeparationCore,
  placedA: Float64Array,
  atA: number,
  plane: ISeparationPlane,
  placedB: Float64Array,
  atB: number,
  up: Float64Array,
  within: number,
  work: ISeparationWorkspace,
  out: ISeparation | null,
  rank: boolean = false,
): boolean {
  work.exact = undefined;
  const x: number = up[0]!, y: number = up[1]!, z: number = up[2]!;
  const qx: number = placedA[atA +
    3]!, qy: number = placedA[atA +
    4]!, qz: number = placedA[atA +
    5]!, qw: number = placedA[atA +
    6]!;
  const ax = placedA[atA]!, ay = placedA[atA + 1]!, az = placedA[atA + 2]!;
  const bx = placedB[atB]!, by = placedB[atB + 1]!, bz = placedB[atB + 2]!;
  const originDot = x * (ax - bx) + y * (ay - by) + z * (az - bz);
  const { height: level, position } = plane;
  // The plane's normal in the core's frame.
  const hx: number = -2 *
    (qy * z -
    qz * y), hy: number = -2 *
    (qz * x -
    qx * z), hz: number = -2 *
    (qx * y -
    qy * x);
  const nx: number = x + qw * hx - (qy * hz - qz * hy);
  const ny: number = y + qw * hy - (qz * hx - qx * hz);
  const nz: number = z + qw * hz - (qx * hy - qy * hx);
  const { vertices, count } = a;
  const centre = a.origin ?? a.centre;
  const offsets = a.corners ?? a.offsets;
  const centreDot: number = nx * centre[0]! + ny * centre[1]! + nz * centre[2]!;
  // Bound the three projections, subtractions, radius and gradual
  // underflow. A large common origin alone cannot prove a rejection.
  // The plane's position may cancel in its height, so it counts in full.
  const scale = Math.abs(ax) + Math.abs(ay) + Math.abs(az) + Math.abs(bx) + Math.abs(by) + Math.abs(bz) +
    Math.abs(centre[0]!) + Math.abs(centre[1]!) + Math.abs(centre[2]!) +
    Math.abs(position[0]!) + Math.abs(position[1]!) + Math.abs(position[2]!) + a.reach;
  const error = 64 * (Number.EPSILON * scale + Number.MIN_VALUE) + (a.turnError ?? 0);
  const height = originDot - level;
  const centreHeight = height + centreDot;
  if (!a.origin && centreHeight - a.reach > within + error) return false;
  let leastOffset: number = Infinity;
  let least: number = Infinity;
  if (offsets !== undefined) {
    for (let o: number = 0; o < 3 * count; o += 3) {
      leastOffset = Math.min(
        leastOffset,
        nx * offsets[o]! + ny * offsets[o + 1]! + nz * offsets[o + 2]!,
      );
    }
  } else {
    for (let o: number = 0; o < 3 * count; o += 3) {
      least = Math.min(
        least,
        nx * vertices[o]! + ny * vertices[o + 1]! + nz * vertices[o + 2]!,
      );
    }
  }
  let discDrop: number = 0;
  if (a.disc !== null) {
    const { axis, radius } = a.disc;
    const cx: number = ny * axis[2]! -
      nz * axis[1]!, cy: number = nz * axis[0]! -
      nx * axis[2]!, cz: number = nx * axis[1]! -
      ny * axis[0]!;
    discDrop = radius * Math.sqrt(cx * cx + cy * cy + cz * cz);
    if (offsets !== undefined) leastOffset -= discDrop;
    else least -= discDrop;
  }
  const support = offsets ? leastOffset : least;
  let distance = (offsets ? centreHeight : height) + support - a.radius;
  const normalGrid = rank || !(Math.abs(distance - within) > error && Math.abs(distance) > error &&
    error < SEPARATION_SHARE * a.reach) ? separationPlaneNormal(plane.turns, placedB, atB) : undefined;
  if (normalGrid) {
    // Any of the origins may cancel a local support, and both solids may
    // take the same turn. Place the original corners and the original
    // plane on one grid before taking differences.
    const [i, j, k] = normalGrid;
    const corners = a.source ?? offsets ?? vertices;
    const { grid, radius, scale } = sphereSeparationGrid(
      placedA, atA, placedB, atB, ZERO, 0, ZERO, 0, a.radius, discDrop, false,
      offsets ? centre : undefined, position, corners, a.translationError, undefined, a.turns, plane.turns,
    );
    const base = i * grid[6]! + j * grid[7]! + k * grid[8]!;
    let lowest: bigint | undefined;
    for (let o = grid.length - 3 * count; o < grid.length; o += 3) {
      const side = i * grid[o]! + j * grid[o + 1]! + k * grid[o + 2]! - base;
      if (lowest === undefined || side < lowest) lowest = side;
    }
    const side = lowest!;
    // The corner stands side / |n| over the plane, a signed root which
    // competes with the other gaps on the same exact ordering.
    const denominator = i * i + j * j + k * k;
    const value = {
      grid, squared: side * side * denominator, radius: radius * denominator, denominator, scale, interior: side < 0n,
    };
    roundSeparationGrid(value, work.sphere, within);
    // The lower end is the greatest binary64 value no larger than the gap.
    if (work.sphere.near >= within) return false;
    distance = work.sphere.distance;
    if (work.sphere.near !== work.sphere.far) work.exact = value;
  } else if (distance >= within) return false;
  if (out === null) return true;

  const steep: boolean = Math.abs(nz) > Math.abs(nx) &&
    Math.abs(nz) > Math.abs(ny);
  const flat: number = steep ? hypotBinary64(ny, nz) : hypotBinary64(nx, ny);
  const ux: number = steep ? 0 : -ny / flat, uy: number = steep ? nz / flat : nx / flat, uz: number = steep ? -ny / flat : 0;
  const vx: number = ny * uz -
    nz * uy, vy: number = nz * ux -
    nx * uz, vz: number = nx * uy -
    ny * ux;
  const [corners, middle] = work.polygons;
  const size: number = gatherSeparationFeature(
    a,
    -nx,
    -ny,
    -nz,
    a.tolerance,
    ux,
    uy,
    uz,
    0,
    vx,
    vy,
    vz,
    0,
    corners,
    offsets,
  );
  readPolygonMiddle(corners, size, middle);
  out.only = size === 1;
  const u: number = middle[0]!, v: number = middle[1]!, w: number =
    offsets !== undefined
      ? leastOffset - a.radius
      : least - a.radius;
  const px: number = u * ux +
    v * vx +
    w * nx, py: number = u * uy +
    v * vy +
    w * ny, pz: number = u * uz +
    v * vz +
    w * nz;
  const kx: number = 2 *
    (qy * pz -
    qz * py), ky: number = 2 *
    (qz * px -
    qx * pz), kz: number = 2 *
    (qx * py -
    qy * px);
  const { normal, pointA, pointB } = out;
  out.distance = distance;
  normal.x = -x;
  normal.y = -y;
  normal.z = -z;
  if (normalGrid) {
    // Rotate the support and its centre together. Project that exact
    // point onto the plane before rounding either witness. The signed
    // gap can overflow even though both points are finite.
    const offset = work.corner;
    offset[0] = px;
    offset[1] = py;
    offset[2] = pz;
    const { grid, scale } = sphereSeparationGrid(
      placedA, atA, placedB, atB, offset, 0, ZERO, 0, 0, 0, false, offsets ? centre : undefined, position,
      undefined, a.translationError, undefined, undefined, plane.turns,
    );
    let height = 0n;
    let norm = 0n;
    for (const [k, component] of normalGrid.entries()) {
      height += component * (grid[3 + k]! - grid[6 + k]!);
      norm += component * component;
    }
    for (const [k, axis] of (["x", "y", "z"] as const).entries()) {
      pointA[axis] = coordinate(grid[3 + k]!, 1n);
      pointB[axis] = coordinate(grid[3 + k]! * norm - normalGrid[k]! * height, norm);
    }
    return true;

    function coordinate(value: bigint, denominator: bigint): number {
      const magnitude = roundDyadicQuotient(
        { significand: value < 0n ? -value : value, exponent: scale },
        { significand: denominator, exponent: 0 },
      );
      return value < 0n ? -magnitude : magnitude;
    }
  }
  // Carry the origin separately so a cancelling bone translation
  // cannot consume the local tip or radius before the final sum.
  const world = work.corner;
  if (offsets) placeSeparationPart(placedA, atA, centre, world, 0);
  pointA.x = (offsets ? world[0]! : placedA[atA]!) + (px + qw * kx + qy * kz - qz * ky);
  pointA.y = (offsets ? world[1]! : placedA[atA + 1]!) + (py + qw * ky + qz * kx - qx * kz);
  pointA.z = (offsets ? world[2]! : placedA[atA + 2]!) + (pz + qw * kz + qx * ky - qy * kx);
  // Project the two tangential coordinates, then solve the plane
  // equation along its largest normal component. Subtracting a rounded
  // gap from a distant support can lose the entire plane height.
  const dx = pointA.x - distance * x;
  const dy = pointA.y - distance * y;
  const dz = pointA.z - distance * z;
  const alongX = Math.abs(x) >= Math.abs(y) && Math.abs(x) >= Math.abs(z);
  const alongY = !alongX && Math.abs(y) >= Math.abs(z);
  pointB.x = alongX ? bx + (level - y * (dy - by) - z * (dz - bz)) / x : dx;
  pointB.y = alongY ? by + (level - x * (dx - bx) - z * (dz - bz)) / y : dy;
  pointB.z = alongX || alongY ? dz : bz + (level - x * (dx - bx) - y * (dy - by)) / z;
  return true;
}

const ZERO: Float64Array = new Float64Array(3);

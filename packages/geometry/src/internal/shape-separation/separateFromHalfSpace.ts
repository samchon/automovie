import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISeparation } from "./ISeparation";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { gatherSeparationFeature } from "./gatherSeparationFeature";
import { readPolygonMiddle } from "./readPolygonMiddle";

/**
 * Read the signed separation of a placed core from a half space.
 *
 * A flat side or edge on the plane is witnessed at its middle.
 *
 * @param placedA Seven numbers a bone: the world place, then the quaternion.
 * @param atA First number of the core's bone.
 * @param up The world unit normal out of the half space, then its offset.
 * @param within Give up once the pair is proven at least this far apart.
 * @param out Receives the separation, its normal pointing into the half space.
 *   Null only asks whether the pair is closer than `within`.
 * @returns Whether the pair is closer than `within`.
 */
export function separateFromHalfSpace(
  a: ISeparationCore,
  placedA: Float64Array,
  atA: number,
  up: Float64Array,
  within: number,
  work: ISeparationWorkspace,
  out: ISeparation | null,
): boolean {
  const x: number = up[0]!, y: number = up[1]!, z: number = up[2]!;
  const qx: number = placedA[atA +
    3]!, qy: number = placedA[atA +
    4]!, qz: number = placedA[atA +
    5]!, qw: number = placedA[atA +
    6]!;
  const originDot: number =
    x * placedA[atA]! + y * placedA[atA + 1]! + z * placedA[atA + 2]!;
  const negPlane: number = -up[3]!;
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
  const { centre, vertices, offsets, count } = a;
  const centreDot: number = nx * centre[0]! + ny * centre[1]! + nz * centre[2]!;
  // Cancel the two largest-magnitude terms among `originDot`, `centreDot`, and
  // `-up[3]` before adding local offsets so large-origin cores keep exact height.
  const absOrigin: number = Math.abs(originDot);
  const absCentre: number = Math.abs(centreDot);
  const absPlane: number = Math.abs(negPlane);
  const centreHeight: number =
    absPlane <= absOrigin && absPlane <= absCentre
      ? (originDot + centreDot) + negPlane
      : absOrigin <= absCentre
        ? originDot + (centreDot + negPlane)
        : (originDot + negPlane) + centreDot;
  const height: number = originDot + negPlane;
  if (centreHeight - a.reach >= within)
    return false;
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
  if (a.disc !== null) {
    const { axis, radius } = a.disc;
    const cx: number = ny * axis[2]! -
      nz * axis[1]!, cy: number = nz * axis[0]! -
      nx * axis[2]!, cz: number = nx * axis[1]! -
      ny * axis[0]!;
    const discDrop: number = radius * Math.sqrt(cx * cx + cy * cy + cz * cz);
    if (offsets !== undefined) leastOffset -= discDrop;
    else least -= discDrop;
  }
  const distance: number =
    offsets !== undefined
      ? centreHeight + leastOffset - a.radius
      : height + least - a.radius;
  if (distance >= within) return false;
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
  );
  readPolygonMiddle(corners, size, middle);
  out.only = size === 1;
  const u: number = middle[0]!, v: number = middle[1]!, w: number =
    offsets !== undefined
      ? centreDot + (leastOffset - a.radius)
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
  pointA.x = placedA[atA]! + px + qw * kx + qy * kz - qz * ky;
  pointA.y = placedA[atA + 1]! + py + qw * ky + qz * kx - qx * kz;
  pointA.z = placedA[atA + 2]! + pz + qw * kz + qx * ky - qy * kx;
  pointB.x = pointA.x - distance * x;
  pointB.y = pointA.y - distance * y;
  pointB.z = pointA.z - distance * z;
  return true;
}

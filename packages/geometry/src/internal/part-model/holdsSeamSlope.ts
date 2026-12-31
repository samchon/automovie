import type { IAutoMovieVector3 } from "@automovie/interface";

import { binomialRow } from "../bernstein-polynomials/binomialRow";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { add, cross, dot, length, normalize, scale } from "../vectors/vector3";
import type { ILoftTangents } from "./ILoftTangents";

/**
 * Whether the outward normals of both sides of a seam are proven to stay within an angle over a
 * whole interval. `false` proves nothing about an excess.
 *
 * The normals are polynomials in the interval's parameter, so their cross and dot products lie
 * in the hull of their Bernstein controls. A side that bends takes the flow of both sides or of
 * its peer in place of its own station derivative.
 *
 * @param bends Whether the strip of each side bends.
 * @param sense `1` where both ends run through the seam by rising stations of one side and falling
 *   stations of the other, else `-1`.
 * @param allowed Radians.
 */
export function holdsSeamSlope(
  a: ILoftTangents,
  b: ILoftTangents,
  [bendsA, bendsB]: readonly [boolean, boolean],
  sense: 1 | -1,
  allowed: number,
): boolean {
  if (allowed >= Math.PI) return true;
  const turned = (row: readonly IAutoMovieVector3[]): IAutoMovieVector3[] =>
    row.map((point) => scale(point, sense));
  if (bendsA && bendsB) return holdsShared(a, b, turned, allowed);
  const first: INormals = bendsA
    ? normalsOf(a.ring, turned(b.station), b.radius)
    : normalsOf(a.ring, a.station, a.radius);
  const second: INormals = bendsB
    ? normalsOf(b.ring, turned(a.station), a.radius)
    : normalsOf(b.ring, b.station, b.radius);
  if (allowed >= Math.PI / 2) {
    const one: ICone | undefined = coneOf(first.controls, first.error);
    const other: ICone | undefined = coneOf(second.controls, second.error);
    return one !== undefined && other !== undefined &&
      angleBetween(one.axis, other.axis) + one.angle + other.angle <= allowed;
  }
  const error: number = first.error * reachOf(second.controls) +
    reachOf(first.controls) * second.error + first.error * second.error;
  const { crosses, dots }: IProducts = multiply(first.controls, second.controls);
  const [sine, cosine]: readonly [number, number] = [sinBinary64(allowed), cosBinary64(allowed)];
  return dots.every((value, k) => {
    const clear: number = value - error;
    return clear > 0 && (length(crosses[k]!) + error) * cosine <= sine * clear;
  });
}

/**
 * Both sides take one flow. The two normals then differ by the angle between both ring tangents
 * as seen along that flow, which the cross product of the tangents bounds.
 */
function holdsShared(
  a: ILoftTangents,
  b: ILoftTangents,
  turned: (row: readonly IAutoMovieVector3[]) => IAutoMovieVector3[],
  allowed: number,
): boolean {
  const own: ICone | undefined = coneOf(a.station, a.radius);
  const peer: ICone | undefined = coneOf(turned(b.station), b.radius);
  if (own === undefined || peer === undefined) return false;
  const sum: IAutoMovieVector3 = add(own.axis, peer.axis);
  const spread: number = 2 * sinBinary64(own.angle / 2) + 2 * sinBinary64(peer.angle / 2);
  const size: number = length(sum);
  if (!(size > spread)) return false;
  const flow: IAutoMovieVector3 = scale(sum, 1 / size);
  // How far a ring tangent can lean along the flow.
  const lean = (ring: readonly IAutoMovieVector3[]): number =>
    Math.max(...ring.map((point) => Math.abs(dot(point, flow)))) + (2 * spread / size) * reachOf(ring);
  const ring: IAutoMovieVector3[] = turned(b.ring);
  const loss: number = lean(a.ring) * lean(ring);
  const { crosses, dots }: IProducts = multiply(a.ring, ring);
  const [sine, cosine]: readonly [number, number] = [sinBinary64(allowed), cosBinary64(allowed)];
  return dots.every((value, k) => {
    const clear: number = value - loss;
    return clear > 0 && (allowed >= Math.PI / 2 || length(crosses[k]!) * cosine <= sine * clear);
  });
}

/** Bernstein controls of the cross product of two rows, and how far a normal lies beside them. */
interface INormals {
  readonly controls: readonly IAutoMovieVector3[];
  readonly error: number;
}

function normalsOf(
  ring: readonly IAutoMovieVector3[],
  station: readonly IAutoMovieVector3[],
  radius: number,
): INormals {
  return { controls: multiply(ring, station).crosses, error: reachOf(ring) * radius };
}

interface IProducts {
  readonly crosses: IAutoMovieVector3[];
  readonly dots: number[];
}

/** Controls of the cross and dot products of two Bernstein rows. */
function multiply(a: readonly IAutoMovieVector3[], b: readonly IAutoMovieVector3[]): IProducts {
  const m: number = a.length - 1;
  const n: number = b.length - 1;
  const [first, second, whole]: readonly Float64Array[] = [binomialRow(m), binomialRow(n), binomialRow(m + n)];
  const crosses: IAutoMovieVector3[] = [];
  const dots: number[] = [];
  for (let k: number = 0; k <= m + n; ++k) {
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let value: number = 0;
    for (let i: number = Math.max(0, k - n); i <= Math.min(m, k); ++i) {
      const weight: number = (first![i]! * second![k - i]!) / whole![k]!;
      sum = add(sum, scale(cross(a[i]!, b[k - i]!), weight));
      value += weight * dot(a[i]!, b[k - i]!);
    }
    crosses.push(sum);
    dots.push(value);
  }
  return { crosses, dots };
}

/** A cone that holds every value of a row, by its axis and half angle. */
interface ICone {
  readonly axis: IAutoMovieVector3;
  readonly angle: number;
}

function coneOf(row: readonly IAutoMovieVector3[], radius: number): ICone | undefined {
  const axis: IAutoMovieVector3 = normalize(row.reduce((sum, point) => add(sum, point), { x: 0, y: 0, z: 0 }));
  const near: number = Math.min(...row.map((point) => dot(point, axis)));
  if (!(near > radius)) return undefined;
  return {
    axis,
    angle: Math.max(...row.map((point) => angleBetween(point, axis))) +
      atan2Binary64(radius, Math.sqrt((near - radius) * (near + radius))),
  };
}

function angleBetween(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return atan2Binary64(length(cross(a, b)), dot(a, b));
}

function reachOf(row: readonly IAutoMovieVector3[]): number {
  return Math.max(...row.map(length));
}

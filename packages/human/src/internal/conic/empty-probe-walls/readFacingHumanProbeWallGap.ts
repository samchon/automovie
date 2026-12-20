import { AutoMovieGeometryViewChain } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewChain,
} from "@automovie/interface";

import type { IHumanProbeWallGap } from "./IHumanProbeWallGap";
import type { IHumanProbeWallSide } from "./IHumanProbeWallSide";

/**
 * The walls of `a` at `station` and of `b` at the station where its path
 * comes nearest `a`'s path point there, each read along the ray from its
 * path point toward the other's.
 * Parameter a: The side whose station is given.
 * Parameter station: The station of `a`'s path, mm.
 * Parameter b: The other side.
 * Returns: The gap between the facing walls, the gap required, their midpoint
 * and `b`'s station.
 */
export function readFacingHumanProbeWallGap(
  a: IHumanProbeWallSide,
  station: number,
  b: IHumanProbeWallSide,
): IHumanProbeWallGap {
  const from: AutoMovieVector3Tuple = path(a, station);
  const other: number = nearest(b, from);
  const to: AutoMovieVector3Tuple = path(b, other);
  const near: AutoMovieVector3Tuple = wall(a, station, to);
  const far: AutoMovieVector3Tuple = wall(b, other, from);
  const line: number[] = sub(to, from);
  const length: number = Math.hypot(...line);
  return {
    gap: dot(sub(far, near), line) / length,
    required: 2 * Math.max(a.wall.spacing(station), b.wall.spacing(other)),
    middle: [0, 1, 2].map(
      (c: number): number => (near[c]! + far[c]!) / 2,
    ) as AutoMovieVector3Tuple,
    other,
  };
}

/** A side's path point at a station. */
function path(
  side: IHumanProbeWallSide,
  station: number,
): AutoMovieVector3Tuple {
  const origin: readonly number[] = side.wall.axis.at(station).origin;
  return side.reflected
    ? [origin[0]!, origin[1]!, -origin[2]!]
    : [origin[0]!, origin[1]!, origin[2]!];
}

/**
 * A side's wall point at a station on the ray from its path point toward
 * `target`, projected into the section's plane. A twin's wall is the stored
 * family's wall toward the reflected target, reflected.
 */
function wall(
  side: IHumanProbeWallSide,
  station: number,
  target: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  if (side.reflected) {
    const point: AutoMovieVector3Tuple = wall(
      { wall: side.wall, reflected: false },
      station,
      [target[0], target[1], -target[2]],
    );
    return [point[0], point[1], -point[2]];
  }
  const frame: IAutoMovieLoftSectionFrame = side.wall.axis.at(station);
  const toward: number[] = sub(target, frame.origin);
  const phi: number = Math.atan2(dot(toward, frame.v), dot(toward, frame.u));
  const at: IAutoMovieViewChain.IRead | null = AutoMovieGeometryViewChain.read(
    side.wall.section(station),
    phi,
  );
  if (at === null)
    throw new Error(
      `empty probes: ${side.wall.family.name}'s section at ${station} mm has no wall at phase ${phi}`,
    );
  const radius: number = Math.hypot(...at.point);
  return [0, 1, 2].map(
    (c: number): number =>
      frame.origin[c]! +
      radius * (Math.cos(phi) * frame.u[c]! + Math.sin(phi) * frame.v[c]!),
  ) as AutoMovieVector3Tuple;
}

/**
 * The station of a side's path nearest a point: the best station of a
 * millimetre grid over the fields' domain, then the root of the distance's
 * derivative, `(C(s) - p) . C'(s)`, by regula falsi on the grid steps either
 * side, which is exact on a straight path.
 */
function nearest(
  side: IHumanProbeWallSide,
  point: AutoMovieVector3Tuple,
): number {
  const [first, last]: [number, number] = [
    side.wall.family.knots[0]!,
    side.wall.family.knots.at(-1)!,
  ];
  function distance(s: number): number {
    return Math.hypot(...sub(path(side, s), point));
  }
  let best: number = first;
  for (let s: number = first; s <= last; s += 1)
    if (distance(s) < distance(best)) best = s;
  if (distance(last) < distance(best)) best = last;
  function slope(s: number): number {
    const h: number = 1e-3;
    const [lo, hi]: [number, number] = [
      Math.max(first, s - h),
      Math.min(last, s + h),
    ];
    return dot(sub(path(side, s), point), sub(path(side, hi), path(side, lo)));
  }
  let [lo, hi]: [number, number] = [
    Math.max(first, best - 1),
    Math.min(last, best + 1),
  ];
  let [flo, fhi]: [number, number] = [slope(lo), slope(hi)];
  if (flo > 0 || fhi < 0) return best;
  for (let k: number = 0; k < 100 && hi - lo > 1e-12; ++k) {
    const s: number =
      fhi === flo ? (lo + hi) / 2 : lo - (flo * (hi - lo)) / (fhi - flo);
    const f: number = slope(s);
    if (f === 0) return s;
    if (f < 0) [lo, flo] = [s, f];
    else [hi, fhi] = [s, f];
    if (Math.abs(f) < 1e-15) return s;
  }
  return Math.abs(flo) <= Math.abs(fhi) ? lo : hi;
}

/**
 * The difference of two points.
 */
function sub(a: readonly number[], b: readonly number[]): number[] {
  return [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
}

/**
 * The dot product of two vectors.
 */
function dot(a: readonly number[], b: readonly number[]): number {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

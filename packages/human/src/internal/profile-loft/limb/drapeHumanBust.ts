import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { turnHumanSection } from "./turnHumanSection";

type Tube = Pick<IHumanLimbTube, "frame" | "at" | "bust" | "mound">;
type Point = AutoMovieVector3Tuple;

/**
 * Return the lower pole to the rib wall in a local vertical section.
 *
 * The horizontal bust and underbust tapes constrain the two end curves.
 * Between them the material station can double back in height. Read the
 * underlying rib at the displaced level so the fold never cuts a sloping
 * chest wall. The displacement and its first derivative vanish on the rim
 * and its first two derivatives vanish along the bust tape.
 *
 * ESTIMATE for projected breasts. A quintic t²(1-t)³ peaks at 2/5.
 * Limit the descent to half the projection. Since t(1-t)³ ≤ 27/256,
 * a coefficient of 9 keeps the entire return above the underbust tape,
 * while its height derivative at t=1/6 can be negative.
 * The transverse taper and the rim follow the fitted elliptical support.
 */
export function drapeHumanBust(
  tube: Tube, bearings: readonly number[] = [], supports?: number[],
): IHumanLimbTube["at"] {
  const { mound, bust, frame, at } = tube;
  if (!mound || !bust || mound.height <= 0 || mound.fold <= 0) return at;
  const { place, fold, half, direction, height } = mound;
  const bottom: number = place - fold;
  const low: number = frame(bottom).origin[1];
  const rise: number = frame(place).origin[1] - low;
  if (rise <= 0) return at;
  const medial: number = Math.min(half, 90 - direction);
  if (medial <= 0 || half <= 0) return at;
  const amplitude: number = Math.min(height / (2 * rise) / (4 * 27 / 3125), 9);
  if (supports) {
    // The central meridian has the greatest descent. Its height is
    // proportional to 1 - s - amplitude * s³(1 - s)². Keep both turns
    // of a returning profile, and the intervening steepest tangent.
    // A shallow mound has no such pair and needs no extra stations.
    const slope = (s: number): number => 1 + amplitude * s * s * (1 - s) * (3 - 5 * s);
    const steepest: number = (6 + Math.sqrt(6)) / 10;
    if (slope(steepest) < 0) {
      const turn = (positive: number, negative: number): number => {
        // Bisect adjacent representable stations so a near-double
        // root remains on its own branch of the vertical profile.
        for (;;) {
          const next: number = (positive + negative) / 2;
          if (next === positive || next === negative) return place - fold * next;
          if (slope(next) < 0) negative = next;
          else positive = next;
        }
      };
      supports.push(turn(1, steepest), place - fold * steepest, turn(0.6, steepest));
    }
  }
  const wall = (station: number, turn: number): Point => {
    const point: Point = at(station, turn);
    if (station <= bottom) return point;
    const depth: number = bust(station, turn);
    if (depth === 0) return point;
    const { cos, sin } = turnHumanSection(turn);
    const { side, front } = frame(station);
    return [
      point[0] - depth * (cos * side[0] + sin * front[0]),
      point[1] - depth * (cos * side[1] + sin * front[1]),
      point[2] - depth * (cos * side[2] + sin * front[2]),
    ];
  };
  const footprint = (turn: number): number => {
    const offset: number = 90 - Math.abs(M.shortestDegrees(turn - 90)) - direction;
    const u: number = offset / (offset > 0 ? medial : half);
    return 1 - u * u;
  };
  // Each material meridian has one attachment to the intact rib ring.
  // Prepare its basis once, including the two attachment samples.
  const basis = (turn: number) => {
    const a: Point = at(bottom, turn - 0.5);
    const b: Point = at(bottom, turn + 0.5);
    const nx: number = b[2] - a[2];
    const nz: number = a[0] - b[0];
    return { nx, nz, length: Math.sqrt(nx * nx + nz * nz), ...turnHumanSection(turn) };
  };
  const sections = new Map<number, ReturnType<typeof basis>>();
  for (const turn of bearings) if (footprint(turn) > 0) sections.set(turn, basis(turn));
  return (station, turn) => {
    if (station <= bottom || station >= place) return at(station, turn);
    const support: number = footprint(turn);
    const down: number = (place - station) / fold;
    if (support <= down * down) return at(station, turn);
    const span: number = Math.sqrt(support);
    const s: number = down / span;
    const t: number = 1 - s;
    const sag: number = amplitude * support * support * t * t * s * s * s;
    const target: number = station - fold * sag;
    const base: Point = wall(target, turn);
    const lift: number = bust(station, turn);
    // The chord at the attachment defines the local outward normal.
    // Stay radial at the measured tape and approach the normal in the
    // return. The two half-degree samples lie on the intact rib ring.
    const { nx, nz, length, cos, sin } = sections.get(turn) ?? basis(turn);
    const { side, front } = frame(station);
    const x: number = cos * side[0] + sin * front[0];
    const y: number = cos * side[1] + sin * front[1];
    const z: number = cos * side[2] + sin * front[2];
    const blend: number = length > 0 ? support * s * s : 0;
    const normal: number = length > 0 ? lift * blend / length : 0;
    return [
      base[0] + lift * (1 - blend) * x + normal * nx,
      base[1] + lift * y,
      base[2] + lift * (1 - blend) * z + normal * nz,
    ];
  };
}

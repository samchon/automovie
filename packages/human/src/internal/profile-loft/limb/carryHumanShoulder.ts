import { AutoMovieGeometryPchip64 } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { findRowByPlace } from "../shared-topology/findRowByPlace";
import { attachHumanProfile } from "./attachHumanProfile";

/**
 * Carry the seated shoulder into the material sections read at the armhole.
 *
 * The fitter moves only depth. Keep its accepted displacement, including
 * any reduction needed to preserve orientation, on this side's unwrapped
 * bearings. Two unshifted adjacent rows exclude all influence across the
 * tape. The original arm and its wrist and palm readers remain reusable.
 */
export function carryHumanShoulder(
  arm: IHumanSkinSketch,
  rows: IHumanSkinSketch["rows"],
): IHumanSkinSketch {
  if (arm.rows === rows) return arm;
  const { profile, wristBearings: turns, places } = arm;
  const sketch: IHumanSkinSketch = { ...arm, rows };
  if (!profile || !turns || !places || turns.length < 3)
    return attachHumanProfile(sketch, profile);
  const n: number = turns.length;
  const first: number = turns[0]!;
  const angles: number[] = turns.map((turn) => turn - 360 * Math.floor((turn - first) / 360));
  // A folded wrist projection already has a finding. It cannot supply
  // a single-valued inverse from bearing to material column.
  for (let i = 1; i < n; ++i)
    if (!(angles[i]! > angles[i - 1]!)) return attachHumanProfile(sketch, profile);
  const knots: number[] = [angles[n - 1]! - 360, ...angles, first + 360, angles[1]! + 360];
  const changes: Map<number, AutoMovieGeometryPchip64> = new Map();
  let low: number = rows.length;
  let high: number = -1;
  for (let i = 1; i + 1 < rows.length && places[i]! <= profile.reach.to; ++i) {
    const original = arm.rows[i]!;
    const seated = rows[i]!;
    if (!seated.some((point, k) => point[2] !== original[k]![2])) continue;
    const z: number[] = seated.map((point, k) => point[2] - original[k]![2]);
    // Periodic neighbours give both copies of the first meridian
    // identical secants. The last-to-first span has its true width.
    changes.set(i, new AutoMovieGeometryPchip64(knots, [z[n - 1]!, ...z, z[0]!, z[1]!]));
    low = Math.min(low, i - 1);
    high = i + 1;
  }
  if (high < low) return attachHumanProfile(sketch, profile);
  const at = (place: number, turn: number): AutoMovieVector3Tuple => {
    const point: AutoMovieVector3Tuple = profile.at(place, turn);
    if (place <= places[low]! || place >= places[high]!) return point;
    const position: number = findRowByPlace(places, place);
    const row: number = Math.floor(position);
    if (!changes.has(row) && !changes.has(row + 1)) return point;
    const angle: number = turn - 360 * Math.floor((turn - first) / 360);
    const shift = (i: number): number => changes.get(i)?.at(angle) ?? 0;
    let depth: number = shift(row);
    if (position !== row) {
      // Only the two incident secants determine each limited slope.
      // Pin the first and last guards to the unmodified tangent.
      const start: number = Math.max(low, row - 1);
      const end: number = Math.min(high, row + 2);
      const axis: number[] = places.slice(start, end + 1);
      const values: number[] = axis.map((_, i) => i + start === row ? depth : shift(i + start));
      const slopes: number[] = AutoMovieGeometryPchip64.slopes(axis, values);
      if (start === low) slopes[0] = 0;
      if (end === high) slopes[slopes.length - 1] = 0;
      depth = new AutoMovieGeometryPchip64(axis, values, slopes).at(place);
    }
    return depth === 0 ? point : [point[0], point[1], point[2] + depth];
  };
  return attachHumanProfile(sketch, { ...profile, at });
}

import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsMotionMeasuring } from "../../services/AutoMovieKinematicsMotionMeasuring";
import { PROOF_LIMITS } from "../curve-writing/PROOF_LIMITS";
import { chordRest } from "../curve-writing/chordRest";
import { scalarPieces } from "../motion-addition/scalarPieces";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import type { boundSeen } from "./boundSeen";
import { directedSum } from "./directedSum";

/**
 * Integrate the line between each pair of speeds, including the way before the requested interval.
 * Return null to keep the sampled integral and its findings if any part lacks a bound.
 *
 * The velocity differs from its chord by at most the jerk times the squared duration over eight.
 * The line between speeds lies above the norm of that chord. Its excess over any prefix is at most
 * its total excess, bounded by subtracting the norm of the integrated chord from the integrated line.
 * With acceleration bound A, speed lies below the two lines rising from the ends
 * at slope A and above the two falling lines. Relative to the speed chord,
 * either envelope is a triangle of base h and height at most A h / 2.
 * Its entire area bounds the corresponding signed error of every prefix.
 * A speed bound alone bounds both nonnegative speeds and hence their difference.
 */
export function traceTravel(
  track: ITrack,
  seen: NonNullable<ReturnType<typeof boundSeen>>,
  begun: number,
  { start, end }: IAutoMovieMotionInterval,
  tolerance: number,
  shortest: number,
): AutoMovieKinematicsMotionMeasuring.ITraced | null {
  const times: number[] = [start];
  const coefficients: number[] = [];
  if (start < begun) {
    times.push(begun);
    coefficients.push(0, 0, 0, 0);
  }
  let distance: number = 0;
  let error: number = 0;
  const add = (a: number, b: number, first: ITrackEnd, last: ITrackEnd, depth: number): boolean => {
    const rates = seen.rates(a, b, norm(first.place));
    if (rates === null) return false;
    const span: number = b - a;
    if (rates !== "shorter") {
      const u = first.placeRate;
      const v = last.placeRate;
      const left = norm(u);
      const right = norm(v);
      const sum = length(u[0]! + v[0]!, u[1]! + v[1]!, u[2]! + v[2]!);
      const bend = Math.max(0, left + right - sum) / 2;
      const quadratic = (right - left) / span / 2;
      // Include the rate lost to rounding the quadratic, even at very small coefficients.
      const lost = Math.abs((right - left) - 2 * quadratic * span);
      const deviation = Math.min(
        chordRest(rates.place[3]!, span) + bend,
        rates.place[2]! * span / 4,
        Math.max(rates.place[1]!, left, right),
      );
      const rest = span * (deviation + lost);
      const local = rest + BOUND_ROUNDING * (distance + span * (left + right) + rest) + Number.MIN_VALUE;
      if (local <= tolerance * (span / (end - begun))) {
        error = directedSum(error, local, true);
        if (error > tolerance) return false;
        if (a >= start) {
          times.push(b);
          coefficients.push(distance, left, quadratic, 0);
        }
        distance += span * (left + span * quadratic);
        return true;
      }
    }
    if (depth === PROOF_LIMITS.halvings || span <= shortest) return false;
    const middle = a + span / 2;
    if (middle <= a || middle >= b) return false;
    const at = track.read(middle, "right");
    return !("type" in at) &&
      add(a, middle, first, at, depth + 1) &&
      add(middle, b, at, last, depth + 1);
  };
  const cuts = new Set([end]);
  for (const cut of [start, ...track.cuts, ...seen.knots])
    if (cut > begun && cut < end) cuts.add(cut);
  let from = begun;
  for (const to of [...cuts].sort((a, b) => a - b)) {
    const first = track.read(from, "right");
    if ("type" in first) return null;
    const last = track.read(to, "left");
    if ("type" in last || !add(from, to, first, last, 0)) return null;
    from = to;
  }
  return { unit: "m", values: scalarPieces(times, coefficients), error };
}

function norm(vector: Float64Array): number {
  return length(vector[0]!, vector[1]!, vector[2]!);
}

function length(x: number, y: number, z: number): number {
  const { hypot } = AutoMovieGeometryMath;
  return hypot(hypot(x, y), z);
}

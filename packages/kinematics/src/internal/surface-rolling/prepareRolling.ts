import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IPlaceState } from "../least-work/IPlaceState";
import { movementIndex } from "../least-work/movementIndex";
import { isStill } from "../staged-motion/isStill";
import type { IRollingPair } from "./IRollingPair";
import { placeRound } from "./placeRound";
import { rollingCuts } from "./rollingCuts";
import { touchRound } from "./touchRound";

/** 3-point Gauss-Legendre nodes and weights on [-1, 1] (exact for degree-5 polynomials). */
const GL3: readonly (readonly [node: number, weight: number])[] = [
  [-Math.sqrt(3 / 5), 5 / 9],
  [0, 8 / 9],
  [Math.sqrt(3 / 5), 5 / 9],
];

/**
 * Prepare the place of a round side over the other one, with its slip since both began to
 * touch, or say what is missing.
 *
 * For fixed orientations on a plane, project the relative translation directly.
 * Otherwise compare a three-point Gauss integral with the two half integrals, sharing the
 * distance allowance by time. Agreement estimates the error. The separate
 * bound on the folded movement is what can certify rolling between readings.
 * Integrate completed parts only up to the requested second and keep their sums.
 *
 * @param interval From the second at which both begin to touch to the last one that is asked.
 * @param distance Distance in metres allowed by this relation.
 *
 * @reference [M. Abramowitz and I. A. Stegun, Handbook of Mathematical Functions (NBS, 1964), §25.4.29]: 3-point Gauss-Legendre quadrature integrating contact-point slip velocity along smooth stretches.
 * @reference [D. J. Montana, The Kinematics of Contact and Grasp, Int. J. Robot. Res. 7(3):17–32 (1988)](https://doi.org/10.1177/027836498800700302): rolling contact slip velocity along the contact tangent plane.
 */
export function prepareRolling(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  pair: IRollingPair,
  interval: IAutoMovieMotionInterval,
  distance: number = staging.staging.tolerance.distance,
): ((second: number, side: AutoMovieCompilerSide) => IRolledSide | string) | string {
  const index = movementIndex({ pieces });
  const constant = (curve: IAutoMovieStagedCurve | null): boolean =>
    curve === null || (!curve.terminal && !curve.repeats && isStill(curve.coefficients, curve.width));
  // Only a single unbroken translation can be differenced at the ends.
  // A change of holder or a jump needs its own one-sided readings.
  const motion = ({ body }: IRollingPair["round"]): "still" | "translation" | "general" => {
    if (body < 0) return "still";
    const own = index.byBody.get(body);
    if (own?.length !== 1) return "general";
    const one = own[0]!;
    if (one.interval.start > interval.start || one.interval.end < interval.end ||
      one.holder >= 0 || one.parted?.length || !one.place || !one.attitude ||
      !constant(one.attitude) || !one.coordinates.every(constant)) return "general";
    if (constant(one.place)) return "still";
    const { times, terminal, repeats } = one.place;
    return !terminal && !repeats && times.length === 2 &&
      times[0]! <= interval.start && times[1]! >= interval.end ? "translation" : "general";
  };
  const lower = motion(pair.flat);
  const upper = motion(pair.round);
  const still = lower === "still" && upper === "still";
  const direct = !still && pair.touch === null && lower !== "general" && upper !== "general";
  let origin: IPlaceState | string | undefined;
  const cuts = still || direct
    ? [interval.start]
    : rollingCuts.prepare(staging, pieces, pair, index.byBody)(interval);
  if (typeof cuts === "string") return cuts;
  const passes = (
    second: number,
    side: AutoMovieCompilerSide,
  ): Slip | string => {
    const seen: IPlaceState | string = placeRound(
      staging,
      pieces,
      pair,
      second,
      side,
      index,
    );
    return typeof seen === "string" ? seen : touchRound(pair, seen).passes;
  };
  /** 3-point Gauss-Legendre quadrature over a single panel `[a, b]`. */
  const panelOver = (a: number, b: number): Slip | string => {
    const span: number = b - a;
    if (span <= 0) return [0, 0];
    const mid: number = a + span / 2;
    const half: number = span / 2;
    let x: number = 0;
    let z: number = 0;
    for (let g: number = 0; g < GL3.length; ++g) {
      const [node, weight] = GL3[g]!;
      const speed: Slip | string = passes(mid + half * node, "right");
      if (typeof speed === "string") return speed;
      const factor: number = half * weight;
      x += factor * speed[0];
      z += factor * speed[1];
    }
    return [x, z];
  };
  /** The two halves of a rejected panel supply the next coarse estimates. */
  const panelTimes: number[] = [cuts[0]!];
  const panelSlips: Slip[] = [[0, 0]];
  const duration = interval.end - interval.start;
  const integrate = (a: number, b: number, whole = panelOver(a, b)): Slip | string => {
    if (typeof whole === "string") return whole;
    const mid = a + (b - a) / 2;
    if (!(a < mid && mid < b))
      return `The clock cannot divide the rolling interval from ${a} to ${b} s to estimate slip.`;
    const left = panelOver(a, mid);
    if (typeof left === "string") return left;
    const right = panelOver(mid, b);
    if (typeof right === "string") return right;
    const fine: Slip = [left[0] + right[0], left[1] + right[1]];
    const error = Math.hypot(fine[0] - whole[0], fine[1] - whole[1]);
    if (!Number.isFinite(error)) return `The slip from ${a} to ${b} s is not finite.`;
    if (error > distance * ((b - a) / duration)) {
      const before = integrate(a, mid, left);
      if (typeof before === "string") return before;
      const after = integrate(mid, b, right);
      if (typeof after === "string") return after;
      return [before[0] + after[0], before[1] + after[1]];
    }
    return fine;
  };
  const slipAt = (second: number, seen: IPlaceState): Slip | string => {
    if (still || second === interval.start) return [0, 0];
    if (direct) {
      origin ??= placeRound(staging, pieces, pair, interval.start, "right", index);
      if (typeof origin === "string") return origin;
      return touchRound(pair, origin).along(
        AutoMovieGeometryVector3.subtract(seen.at.position, origin.at.position),
      );
    }
    // A partial integral always starts at a movement cut. A later query
    // must not change the quadrature nodes used at an earlier second.
    while (panelTimes.length < cuts.length && cuts[panelTimes.length]! <= second) {
      const last = panelTimes.length - 1;
      const end = cuts[last + 1]!;
      const step = integrate(panelTimes[last]!, end);
      if (typeof step === "string") return step;
      const prev = panelSlips[last]!;
      panelTimes.push(end);
      panelSlips.push([prev[0] + step[0], prev[1] + step[1]]);
    }
    // Binary search `panelTimes` for the largest index with `panelTimes[low] <= second`.
    let low: number = 0;
    let high: number = panelTimes.length - 1;
    while (low < high) {
      const mid: number = (low + high + 1) >> 1;
      if (panelTimes[mid]! <= second) low = mid;
      else high = mid - 1;
    }
    const base: Slip = panelSlips[low]!;
    if (second === panelTimes[low]!) return base;
    const partial: Slip | string = integrate(panelTimes[low]!, second);
    return typeof partial === "string"
      ? partial
      : [base[0] + partial[0], base[1] + partial[1]];
  };

  return (
    second: number,
    side: AutoMovieCompilerSide,
  ): IRolledSide | string => {
    if (second < interval.start || second > interval.end)
      return "The surfaces do not touch at this second.";
    const seen: IPlaceState | string = placeRound(
      staging,
      pieces,
      pair,
      second,
      side,
      index,
    );
    if (typeof seen === "string") return seen;
    const slip = slipAt(second, seen);
    if (typeof slip === "string") return slip;
    const { position, rotation } = seen.at;
    return {
      at: {
        position: AutoMovieGeometryVector3.subtract(
          position,
          AutoMovieGeometryQuaternion.rotateVector(rotation, pair.pivot),
        ),
        rotation,
      },
      slip,
    };
  };
}

/** A round side at one second. */
type IRolledSide = Omit<
  AutoMovieKinematicsStatementMeasuring.IRolled,
  "statement"
>;

type Slip = readonly [x: number, z: number];

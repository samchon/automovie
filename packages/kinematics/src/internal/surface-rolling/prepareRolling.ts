import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IPlaceState } from "../least-work/IPlaceState";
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

/** Maximum span of one 3-point Gauss-Legendre panel on a smooth stretch, seconds. */
const PANEL_SECONDS: number = 0.25;

/**
 * Prepare the place of a round side over the other one, with its slip since both began to
 * touch, or say what is missing.
 *
 * Precomputes cumulative slip at every smooth cut using 3-point Gauss-Legendre quadrature
 * so reads binary-search the cut table in O(log C) and integrate only the final partial span.
 *
 * @param interval From the second at which both begin to touch to the last one that is asked.
 *
 * @reference [M. Abramowitz and I. A. Stegun, Handbook of Mathematical Functions (NBS, 1964), §25.4.29]: 3-point Gauss-Legendre quadrature integrating contact-point slip velocity along smooth stretches.
 * @reference [D. J. Montana, The Kinematics of Contact and Grasp, Int. J. Robot. Res. 7(3):17–32 (1988)](https://doi.org/10.1177/027836498800700302): rolling contact slip velocity along the contact tangent plane.
 */
export function prepareRolling(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  pair: IRollingPair,
  interval: IAutoMovieMotionInterval,
): ((second: number, side: AutoMovieCompilerSide) => IRolledSide | string) | string {
  const cuts: readonly number[] | string = rollingCuts(
    staging,
    pieces,
    pair,
    interval,
  );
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
  /** Precomputed cumulative slip at every GL3 panel boundary across all cuts. */
  const panelTimes: number[] = [cuts[0]!];
  const panelSlips: Slip[] = [[0, 0]];
  for (let cut: number = 0; cut + 1 < cuts.length; ++cut) {
    const start: number = cuts[cut]!;
    const end: number = cuts[cut + 1]!;
    const span: number = end - start;
    if (!(span > 0)) continue;
    for (let panel: number = 0; ; ++panel) {
      const a: number = start + panel * PANEL_SECONDS;
      if (!(a < end)) break;
      const next: number = start + (panel + 1) * PANEL_SECONDS;
      const b: number = next > a && next < end ? next : end;
      const step: Slip | string = panelOver(a, b);
      if (typeof step === "string") return step;
      const prev: Slip = panelSlips[panelSlips.length - 1]!;
      panelTimes.push(b);
      panelSlips.push([prev[0] + step[0], prev[1] + step[1]]);
      if (b === end) break;
    }
  }
  const slipAt = (second: number): Slip | string => {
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
    const partial: Slip | string = panelOver(panelTimes[low]!, second);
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
    const slip: Slip | string = slipAt(second);
    if (typeof slip === "string") return slip;
    const seen: IPlaceState | string = placeRound(
      staging,
      pieces,
      pair,
      second,
      side,
    );
    if (typeof seen === "string") return seen;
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

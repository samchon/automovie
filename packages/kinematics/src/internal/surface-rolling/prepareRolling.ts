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
  /** 3-point Gauss-Legendre quadrature over one smooth span. */
  const wayOver = (start: number, end: number): Slip | string => {
    const span: number = end - start;
    if (span <= 0) return [0, 0];
    const panels: number = Math.max(1, Math.ceil(span / PANEL_SECONDS));
    const h: number = span / panels;
    const half: number = h / 2;
    let x: number = 0;
    let z: number = 0;
    for (let panel: number = 0; panel < panels; ++panel) {
      const mid: number = start + (panel + 0.5) * h;
      for (let g: number = 0; g < GL3.length; ++g) {
        const [node, weight] = GL3[g]!;
        const speed: Slip | string = passes(mid + half * node, "right");
        if (typeof speed === "string") return speed;
        const factor: number = half * weight;
        x += factor * speed[0];
        z += factor * speed[1];
      }
    }
    return [x, z];
  };
  /** Precomputed cumulative slip at every cut (populated eagerly up to interval end). */
  const known: Slip[] = [[0, 0]];
  const reach = (from: Slip, start: number, end: number): Slip | string => {
    if (end <= start) return from;
    const way: Slip | string = wayOver(start, end);
    return typeof way === "string"
      ? way
      : [from[0] + way[0], from[1] + way[1]];
  };
  for (let cut: number = 0; cut + 1 < cuts.length; ++cut) {
    const next: Slip | string = reach(known[cut]!, cuts[cut]!, cuts[cut + 1]!);
    if (typeof next === "string") return next;
    known.push(next);
  }
  const slipAt = (second: number): Slip | string => {
    // Binary search `cuts` for the largest index with `cuts[cut] <= second`.
    let low: number = 0;
    let high: number = cuts.length - 1;
    while (low < high) {
      const mid: number = (low + high + 1) >> 1;
      if (cuts[mid]! <= second) low = mid;
      else high = mid - 1;
    }
    return second === cuts[low]!
      ? known[low]!
      : reach(known[low]!, cuts[low]!, second);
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

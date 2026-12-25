import {
  AutoMovieGeometryMotionSampling,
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

/**
 * Prepare the place of a round side over the other one, with its slip since both began to
 * touch, or say what is missing.
 *
 * The slip is the sum of the speed of its own point where it touches, by the rule of Simpson
 * over steps of {@link AutoMovieGeometryMotionSampling.FRAME_STEP}. It is added up to the second that is asked and no further.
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
  /** The way within one smooth piece. */
  const wayOver = (start: number, end: number): Slip | string => {
    const steps: number = Math.ceil((end - start) / AutoMovieGeometryMotionSampling.FRAME_STEP);
    let [x, z]: Slip = [0, 0];
    // Each second between two steps closes one and opens the next.
    for (let half: number = 0; half <= 2 * steps; ++half) {
      const isEnd: boolean = half === 2 * steps;
      const speed: Slip | string = passes(
        isEnd ? end : start + ((end - start) * half) / (2 * steps),
        isEnd ? "left" : "right",
      );
      if (typeof speed === "string") return speed;
      const share: number =
        ((half === 0 || isEnd ? 1 : half % 2 === 1 ? 4 : 2) * (end - start)) /
        (6 * steps);
      [x, z] = [x + share * speed[0], z + share * speed[1]];
    }
    return [x, z];
  };
  /** The slip at each cut that was reached. */
  const known: Slip[] = [[0, 0]];
  const reach = (from: Slip, start: number, end: number): Slip | string => {
    if (end <= start) return from;
    const way: Slip | string = wayOver(start, end);
    return typeof way === "string"
      ? way
      : [from[0] + way[0], from[1] + way[1]];
  };
  const slipAt = (second: number): Slip | string => {
    let cut: number = 0;
    for (; cut + 1 < cuts.length && cuts[cut + 1]! <= second; ++cut)
      if (known.length === cut + 1) {
        const next: Slip | string = reach(
          known[cut]!,
          cuts[cut]!,
          cuts[cut + 1]!,
        );
        if (typeof next === "string") return next;
        known.push(next);
      }
    return reach(known[cut]!, cuts[cut]!, second);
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

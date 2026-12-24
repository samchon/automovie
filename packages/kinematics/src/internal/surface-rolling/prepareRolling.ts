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
import { prepareFlow } from "./prepareFlow";
import { rollingCuts } from "./rollingCuts";
import { touchRound } from "./touchRound";

/**
 * Prepare the slip of a round side over the other one since both began to touch, or say what is
 * missing.
 *
 * It is added up from the speed of the round side's own point where it touches, within a
 * quarter of the tolerance of a distance.
 *
 * @param interval From the second at which both begin to touch to the last one that is asked.
 * @param whole Seconds over which the error may add up.
 */
export function prepareRolling(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  pair: IRollingPair,
  interval: IAutoMovieMotionInterval,
  whole: number,
): ((second: number, side: AutoMovieCompilerSide) => IRolledSide | string) | string {
  const { distance, time } = staging.staging.tolerance;
  const cuts: readonly number[] | string = rollingCuts(
    staging,
    pieces,
    pair,
    interval,
  );
  if (typeof cuts === "string") return cuts;
  const flow = prepareFlow({
    rates: (second, side) => {
      const seen: IPlaceState | string = placeRound(
        staging,
        pieces,
        pair,
        second,
        side,
      );
      return typeof seen === "string"
        ? seen
        : Float64Array.from(touchRound(pair, seen).passes);
    },
    begin: Float64Array.of(0, 0),
    cuts,
    away: ([x, z], [otherX, otherZ]) =>
      Math.sqrt((x! - otherX!) ** 2 + (z! - otherZ!) ** 2),
    allowed: distance / 4,
    whole,
    shortest: time,
  });

  return (
    second: number,
    side: AutoMovieCompilerSide,
  ): IRolledSide | string => {
    if (second < interval.start || second > interval.end)
      return "The surfaces do not touch at this second.";
    const reached: Float64Array | string = flow(second);
    if (typeof reached === "string") return reached;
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
      slip: [reached[0]!, reached[1]!],
    };
  };
}

/** A round side at one second. */
type IRolledSide = Omit<AutoMovieKinematicsStatementMeasuring.IRolled, "statement">;

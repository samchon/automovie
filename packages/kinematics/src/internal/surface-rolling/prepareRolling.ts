import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { ITrackEnd } from "../motion-measuring/ITrackEnd";
import type { IRollingPair } from "./IRollingPair";
import type { IRollingState } from "./IRollingState";
import { placeRound } from "./placeRound";
import { prepareFlow } from "./prepareFlow";
import { rollingCuts } from "./rollingCuts";
import { rollingRates } from "./rollingRates";
import { turnRound } from "./turnRound";

/** A round side at one second. */
interface IRolledSide extends Omit<AutoMovieKinematicsStatementMeasuring.IRolled, "statement"> {
  /** Turn that was added about the axis of its site, with whole turns, degrees. */
  readonly turn: number;

  /** Its rate, degrees per second. */
  readonly turnRate: number;
}

/**
 * Prepare the way of a round side over a flat one since both began to touch, or say what is
 * missing.
 *
 * The slip is added up from the speed of the round side's own point where it touches. When it
 * may turn, its turn is found in the same sum, because on a curved way the turn depends on
 * the attitude that it has itself brought about. Each sum is within a quarter of the
 * tolerance of a distance, a turn by the way that it carries the farthest point.
 *
 * @param interval From the second at which both begin to touch to the last one that is asked.
 * @param whole Seconds over which the error may add up.
 * @param turns Whether the round side turns by what its way asks.
 */
export function prepareRolling(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  pair: IRollingPair,
  interval: IAutoMovieMotionInterval,
  whole: number,
  turns: boolean,
): ((second: number, side: AutoMovieCompilerSide) => IRolledSide | string) | string {
  const { pivot, surface } = pair;
  const { distance, time } = staging.staging.tolerance;
  const cuts: readonly number[] | string = rollingCuts(staging, pieces, pair, interval);
  if (typeof cuts === "string") return cuts;
  const reach: number = Math.max(...surface.points.map(AutoMovieGeometryVector3.length)) + surface.radius + (surface.disc?.radius ?? 0);
  const ratesAt = (second: number, side: AutoMovieCompilerSide, state: Float64Array): IRollingState | string => {
    const seen: ITrackEnd | string = placeRound(staging, pieces, pair, second, side);
    return typeof seen === "string" ? seen : rollingRates(pair, seen, stateOf(state), turns);
  };
  const flow = prepareFlow({
    rates: (second, side, state) => {
      const found: IRollingState | string = ratesAt(second, side, state);
      return typeof found === "string" ? found : Float64Array.of(found.turn, ...found.spin, ...found.slip);
    },
    begin: Float64Array.of(0, 0, 0, 0, 1, 0, 0),
    cuts,
    away: (one, other) => {
      const [turn, x, y, z, w, across, along] = one.map((value: number, index: number): number => value - other[index]!);
      return Math.max(Math.abs(turn!) * reach, 2 * reach * Math.sqrt(x! * x! + y! * y! + z! * z! + w! * w!), Math.sqrt(across! * across! + along! * along!));
    },
    allowed: distance / 4,
    whole,
    shortest: time,
  });

  return (second: number, side: AutoMovieCompilerSide): IRolledSide | string => {
    if (second < interval.start || second > interval.end) return "The surfaces do not touch at this second.";
    const reached: Float64Array | string = flow(second);
    if (typeof reached === "string") return reached;
    const seen: ITrackEnd | string = placeRound(staging, pieces, pair, second, side);
    if (typeof seen === "string") return seen;
    const rates: IRollingState | string = ratesAt(second, side, reached);
    if (typeof rates === "string") return rates;
    const state: IRollingState = stateOf(reached);
    const rotation: IAutoMovieQuaternion = turnRound(seen, surface.rolls, state);
    const [x, y, z] = seen.place;
    const middle: IAutoMovieVector3 = { x: x!, y: y!, z: z! };
    return {
      at: { position: AutoMovieGeometryVector3.subtract(middle, AutoMovieGeometryQuaternion.rotateVector(rotation, pivot)), rotation },
      slip: state.slip,
      turn: AutoMovieGeometryMath.degrees(state.turn),
      turnRate: AutoMovieGeometryMath.degrees(rates.turn),
    };
  };
}

function stateOf([turn, x, y, z, w, across, along]: Float64Array): IRollingState {
  return { turn: turn!, spin: [x!, y!, z!, w!], slip: [across!, along!] };
}

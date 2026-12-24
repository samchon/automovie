import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryRandom as Random,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanAttributeEffects as Effects,
  IAutoMovieCrowdAgent,
  IAutoMovieMotionSpacingAvoiding as Spacing,
} from "@automovie/interface";

import { responseDelay } from "../../human-selection/responseDelay";
import type { IRig } from "../../performance/retainedRigs";

/**
 * Froude speed and onset from 7d7e401303 prepareGroupDesiredSpeed and human-response/latency.
 * The heard band uses the same mean and coefficient of variation at both skill endpoints.
 */
export function crowdPace(
  { pace, flight, latency, start }: Context.IData<Spacing>, subject: string, rig: IRig,
): Pick<IAutoMovieCrowdAgent, "speed" | "start" | "herding"> {
  const { effects, spread } = pace;
  const morale: number = rig.attributes?.morale ?? 1;
  function effect(pair: Effects.IEffect | undefined, value: number): number {
    return pair ? pair.low + (pair.high - pair.low) * value : 1;
  }
  function normal(key: string): number {
    const random = Random.createRandom(
      Random.deriveSeed(pace.seed, "group", subject, key),
    );
    return Math.sqrt(-2 * Math.log(Math.max(1e-12, random.float(0)))) *
      Math.cos(2 * Math.PI * random.float(1));
  }
  const fear = flight && effects?.morale;
  const share: number = spread
    ? Math.max(
        spread.least,
        1 + spread.deviation / spread.mean * effect(fear?.fluctuation, morale) * normal("pace"),
      )
    : 1;
  const speed: number = Math.sqrt(pace.froude * Gravity.STANDARD *
    (rig.measures?.get("hipHeight") ?? NaN)) * share *
    effect(effects?.fatigue.pace, rig.attributes?.fatigue ?? 0) * effect(fear?.speed, morale);
  const delay = latency
    ? responseDelay(
        latency,
        Random.deriveSeed(pace.seed, "group", subject, "latency"),
        morale,
      )
    : 0;
  return {
    speed,
    start: start + delay,
    herding: fear ? effect(fear.herding, morale) : 0,
  };
}

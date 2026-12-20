import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryRandom as Random } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context, IAutoMovieCrowdAgent,
  IAutoMovieMotionHumanAttributeEffects as Effects, IAutoMovieMotionSpacingAvoiding as Spacing,
} from "@automovie/interface";

import type { IRig } from "../../performance/retainedRigs";
import { readHumanNormalQuantile } from "./readHumanNormalQuantile";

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
    const random = Random.createRandom(Random.deriveSeed(pace.seed, "group", subject, key));
    return Math.sqrt(-2 * Math.log(Math.max(1e-12, random.float(0)))) * Math.cos(2 * Math.PI * random.float(1));
  }
  const fear = flight && effects?.morale;
  const share: number = spread ? Math.max(spread.least,
    1 + spread.deviation / spread.mean * effect(fear?.fluctuation, morale) * normal("pace")) : 1;
  const speed: number = Math.sqrt((pace.gait === "walk" ? 0.25 : 1.3) * Gravity.STANDARD *
    (rig.measures?.get("hipHeight") ?? NaN)) * share *
    effect(effects?.fatigue.pace, rig.attributes?.fatigue ?? 0) * effect(fear?.speed, morale);
  let delay: number = 0;
  if (latency === "reaction") {
    // HUMAN_REACTION_BANDS.heard and Phi(-2), 7d7e401303 seeded-variation.
    const draw: number = Random.createRandom(Random.deriveSeed(pace.seed, "group", subject, "latency")).float(0);
    const tail: number = 0.022750131948179195;
    const z: number = readHumanNormalQuantile(tail + draw * (1 - 2 * tail));
    const sigma: number = Math.sqrt(Math.log(1 + 0.207 ** 2));
    delay = Math.max(0.1, 0.183 * Math.exp(sigma * z - sigma * sigma / 2) * (1.3 + (1 - 1.3) * morale));
  } else if (latency) delay = Math.max(0, latency.mean + latency.spread * normal("latency"));
  return { speed, start: start + delay, herding: fear ? effect(fear.herding, morale) : 0 };
}

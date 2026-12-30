import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/**
 * Add to the seconds that have passed those of the leg that ends now.
 *
 * What has passed before keeps its second to the last bit. What is decided at the end of the leg
 * stands there, although its own plan never had it come. The end of the staging is no movement and
 * never passes.
 *
 * @param props.staging The reading in whose numbers the leg was played.
 * @param props.seconds The seconds of the schedule that is played.
 * @param props.curved What curves wanted in its plan.
 */
export function passMoments(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly keys?: readonly string[];
  readonly seconds: Float64Array;
  readonly curved: readonly AutoMovieKinematicsMomentTimes.IWanted[];
  readonly decision: AutoMovieKinematicsStepPlaying.IDecision;
  readonly leg: Pick<AutoMovieKinematicsStepPlaying.ILeg, "passed" | "curved">;
}): Pick<AutoMovieKinematicsStepPlaying.ILeg, "passed" | "curved"> {
  const { staging, seconds, curved, decision, leg } = props;
  const keys: readonly string[] = props.keys ??
    AutoMovieKinematicsStagingNaming.nameMoments(staging);
  const passed: Map<string, number> = new Map(leg.passed);
  const add = (key: string, second: number): void => {
    if (!passed.has(key)) passed.set(key, second);
  };
  for (const { moment } of decision.moments)
    if (moment !== 1) add(keys[moment]!, decision.second);
  for (const [moment, key] of keys.entries())
    if (moment !== 1 && seconds[moment]! <= decision.second)
      add(key, seconds[moment]!);

  if (curved.length === 0) return { passed, curved: leg.curved };
  const durations: readonly string[] = AutoMovieKinematicsStagingNaming.nameDurations(
    staging,
    keys,
  );
  const wishes: Map<string, number> = new Map(leg.curved);
  for (const { duration, seconds: wanted } of curved) {
    // A number behind the declared ones is a bound that was found, which has no curve.
    const from: number | undefined = staging.durations[duration]?.from;
    if (
      from !== undefined &&
      passed.has(keys[from]!) &&
      !wishes.has(durations[duration]!)
    )
      wishes.set(durations[duration]!, wanted);
  }
  return { passed, curved: wishes };
}

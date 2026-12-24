import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCounterRandomOperations as CounterRandom,
  AutoMovieGeometryRandom as Random,
  AutoMovieGeometryUnitStepOperations as Unit,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhasesReaction,
  IAutoMovieProficiency,
} from "@automovie/interface";

export namespace readDefence {
  export interface IDefender {
    readonly seed: string;
    readonly proficiency: Context.IData<IAutoMovieProficiency>;
  }

  export interface IStimulus {
    readonly launch: number;
    readonly telegraph: number;
  }
}

/** Absolute time of an unforced response to a visible launch. */
export function readDefence(
  request: Context.IData<IAutoMovieMotionHumanPhasesReaction>,
  defender: readDefence.IDefender,
  stimulus: readDefence.IStimulus,
): number | null {
  const { reading, outcome } = request;
  const { launch, telegraph } = stimulus;
  const { proficiency, seed } = defender;
  // Choosing a desired outcome requires the distribution's feasible
  // quantiles. A free trial must never stand in for that constraint.
  if (outcome !== undefined || telegraph < 0 || telegraph > 1) return null;
  const p = proficiency.type === "level"
    ? { novice: 0, amateur: 1 / 3, trained: 2 / 3, elite: 1 }[proficiency.level]
    : proficiency.p;
  function share(axis: "reaction" | "anticipation"): number | undefined {
    const x = proficiency.axes?.[axis] ?? p;
    return x >= 0 && x <= 1 ? Unit.smoothstep(x) : undefined;
  }
  const reaction = share("reaction");
  const anticipation = share("anticipation");
  if (reaction === undefined || anticipation === undefined) return null;
  function mix(a: number, b: number, u: number): number {
    return a +
    u * (b -
    a);
  }
  // Liu et al. (2018) expert reaction latency parameters; an authored reading
  // replaces the whole distribution.
  const mean = reading
    ? mix(reading.mean.novice, reading.mean.elite, reaction)
    : mix(0.335, 0.29, reaction);
  const deviation = reading
    ? mix(reading.deviation.novice, reading.deviation.elite, reaction)
    : mix(0.06, 0.04, reaction);
  const tail = reading
    ? mix(reading.tail.novice, reading.tail.elite, reaction)
    : mix(0.04, 0.02, reaction);
  const least = reading
    ? mix(reading.lead.least.novice, reading.lead.least.elite, anticipation)
    : mix(0, 0.08, anticipation);
  const most = reading
    ? mix(reading.lead.most.novice, reading.lead.most.elite, anticipation)
    : mix(0.03, 0.15, anticipation);
  if (mean <= 0 || deviation < 0 || tail < 0 || least < 0 || most < least)
    return null;
  // Hohle (1965) ex-Gaussian response draw (reproducible counter order).
  const random = Random.createRandom(Random.deriveSeed(seed, "defence"));
  const [normal] = CounterRandom.drawNormal(random.float(0), random.float(1));
  const latency = mean +
    deviation * normal +
    tail * CounterRandom.drawExponential(random.float(2), 1);
  const answer = launch + latency -
    telegraph * mix(least, most, random.float(3));
  // Detect this operation's own arithmetic overflow.
  return latency >= 0 && !AutoMovieGeometryMath.overflowsBinary64(answer)
    ? answer
    : null;
}

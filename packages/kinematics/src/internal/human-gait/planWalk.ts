import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { GaitDraw } from "./GaitDraw";
import type { IGaitBody } from "./IGaitBody";
import type { IGaitFootprint } from "./IGaitFootprint";
import type { IGaitLeg } from "./IGaitLeg";
import type { IGaitManner } from "./IGaitManner";
import type { IGaitPlan } from "./IGaitPlan";
import type { IGaitStance } from "./IGaitStance";
import type { IGaitStep } from "./IGaitStep";
import { LONGEST_STEP } from "./LONGEST_STEP";
import { assembleGait } from "./assembleGait";
import { layFootprints } from "./layFootprints";
import { nameFootfalls } from "./nameFootfalls";
import { resolveFastestGait } from "./resolveFastestGait";
import { resolveGaitSpeed } from "./resolveGaitSpeed";
import { resolveStepLength } from "./resolveStepLength";
import { settleSteps } from "./settleSteps";
import { soleHeading } from "./soleHeading";
import { timeSteps } from "./timeSteps";
import { varyStepPeriods } from "./varyStepPeriods";

// The walk's step width when a style states none, by the gait's contract.
const WIDTH: number = 0.1;

/** A beat the landings answer. */
interface IBeat {
  /** Seconds between two beats, one step each. */
  period: number;

  /** The second of any beat, from the plan's start. */
  second: number;

  /** The foot whose first landing answers the beat at `second`. Any foot answers any beat when absent. */
  foot?: AutoMovieHumanSide;
}

/** Steps with the seconds through the last weight shift. */
interface ITimed {
  steps: IGaitStep[];
  seconds: number;
}

/**
 * Plan a walk or a run over a route of straight legs, from rest to rest.
 *
 * The gait gives the speed and the speed gives the step. The first and the last
 * weight shift add the time that a body at rest needs, so a short walk takes
 * longer than its distance over its speed.
 *
 * Explicit steps own every place and time: the fewest equal advances within
 * their length, one regular period each, both feet bearing first. The style
 * then changes neither, only the turn of the feet.
 *
 * @param props.seconds The duration to fill, in place of the gait's own speed.
 *   The body then travels at the one speed that fills it.
 * @param props.beat A beat for the landings. The step follows its period, and
 *   the first foot waits for the first beat it can meet.
 * @param props.draw What the steps vary by; an even walk when absent.
 * @param props.wander A value drawn evenly from [0, 1) for an index, which a
 *   drift reads; the body keeps to its legs when absent.
 * @returns The plan. A timing refusal when the duration needs a walk beyond the
 *   change to a run, or a run beyond the fastest one measured; it names the
 *   missing seconds.
 */
export function planWalk(props: {
  entry: IGaitStance;
  body: IGaitBody;
  legs: readonly IGaitLeg[];
  gait: IGaitManner;
  steps?: IAutoMovieMotionHumanWalkParams.ISteps;
  arrival?: number;
  velocity?: IAutoMovieVector3;
  seconds?: number;
  beat?: IBeat;
  draw?: GaitDraw;
  wander?: (index: number) => number;
  on?: string;
}): IAutoMovieResult<IGaitPlan, Registry.IRelative<string>, null> {
  const { entry, body, legs, gait, steps: explicit, seconds: agreed, beat, draw, wander, velocity, on } = props;

  function lay(speed: number): IGaitFootprint[] {
    const step: number = explicit?.length ?? (beat
      ? Math.min(speed * beat.period, LONGEST_STEP * body.hipHeight)
      : resolveStepLength(speed, body.hipHeight, gait.stride ?? 1));
    return layFootprints({
      entry, body, legs, step,
      shortest: explicit !== undefined,
      width: explicit ? body.spacing : (gait.width ?? WIDTH) * body.hipHeight,
      turn: explicit ? 1 : gait.turn ?? 1,
      ...(explicit && { lead: explicit.lead }),
      ...(props.arrival !== undefined && { arrival: props.arrival }),
      style: explicit ? { toeOut: gait.toeOut } : gait, draw, wander,
    });
  }
  function finish({ steps, seconds }: ITimed): IAutoMovieResult<IGaitPlan, Registry.IRelative<string>, null> {
    return { success: true, value: assembleGait({
      entry, body, steps, seconds, events: nameFootfalls(steps),
      ...(velocity && { velocity }),
      ...(steps.length && { arrival: { heading: arrive(steps), root: body.root } }),
      ...(on !== undefined && { on }),
    }) };
  }
  function arrive(steps: readonly IGaitStep[]): number {
    return props.arrival ?? restingHeading(steps, body);
  }
  function time(prints: readonly IGaitFootprint[], speed: number): ITimed {
    const swinging: readonly AutoMovieHumanSide[] = prints.map((print: IGaitFootprint): AutoMovieHumanSide => print.side);
    const factors: readonly number[] = beat ? prints.map((): number => 1) : varyStepPeriods(swinging, gait, draw);
    const steps: IGaitStep[] = timeSteps(prints, prints.map((print: IGaitFootprint, k: number): number =>
      beat ? beat.period : print.length / speed * factors[k]!), gait.swing, 0);
    // The first landing waits for the first beat after the weight shift.
    const landed: number = steps[Math.max(0, steps.findIndex((step: IGaitStep): boolean => step.side === beat?.foot))]!.land;
    return settleSteps({ entry, body, steps, heading: arrive(steps), ...(beat && { earliest: (shift: number): number =>
      beat.second + Math.max(0, Math.ceil((shift + landed - beat.second) / beat.period),
        beat.foot ? 0 : -Infinity) * beat.period - landed }) });
  }

  // Steps with a clock of their own stand still for the rest of a duration.
  function hold({ steps, seconds }: ITimed): IAutoMovieResult<IGaitPlan, Registry.IRelative<string>, null> {
    return agreed !== undefined && seconds > agreed ? late(seconds - agreed) : finish({ steps, seconds: agreed ?? seconds });
  }
  function late(missing: number): IAutoMovieResult<IGaitPlan, Registry.IRelative<string>, null> {
    return motionFailure("motion.travel", "timing", agreed!, "at least " + (agreed! + missing) + " seconds",
      "The route needs " + missing + " more seconds.");
  }

  if (explicit) {
    const prints: IGaitFootprint[] = lay(0);
    const { period, swing } = explicit;
    const steps: IGaitStep[] = timeSteps(prints, prints.map((): number => period), swing, (1 - swing) * period);
    return hold({ steps, seconds: steps.at(-1)?.land ?? 0 });
  }
  const natural: number = resolveGaitSpeed(gait, body.hipHeight);
  const usual: IGaitFootprint[] = lay(natural);
  if (!usual.length) return hold({ steps: [], seconds: 0 });
  if (agreed === undefined || beat) return hold(time(usual, natural));

  const fastest: number = resolveFastestGait(gait, body.hipHeight);
  // The one speed at which footprints fill the duration, or the missing seconds.
  function fill(prints: readonly IGaitFootprint[]): { speed: number; missing: number } {
    const spare: number = agreed! - time(prints, fastest).seconds;
    if (spare <= 0) return { speed: fastest, missing: -spare };
    const length: number = prints.reduce((sum: number, print: IGaitFootprint): number => sum + print.length, 0);
    // Even one swing alone lasts twice the duration at this speed.
    const low: number = length * Math.min(gait.swing, 1) / (2 * agreed!);
    return { missing: 0, speed: Math3.bracketedCrossing({
      f: (speed: number): number => agreed! - time(prints, speed).seconds,
      past: (value: number): boolean => value >= 0,
      low, high: fastest, tolerance: low * 1e-12,
    }).high };
  }
  // The step depends on the speed, so the route is laid again at the speed that
  // the usual steps give.
  const prints: IGaitFootprint[] = lay(fill(usual).speed);
  const { speed, missing }: { speed: number; missing: number } = fill(prints);
  if (missing > 0) return late(missing);
  return finish({ ...time(prints, speed), seconds: agreed });
}

// The heading of the last foot, which rests on its own standing turn.
function restingHeading(steps: readonly IGaitStep[], body: IGaitBody): number {
  const last: IGaitStep = steps.at(-1)!;
  return soleHeading(last.place) - (last.side === "left" ? body.toeOut : -body.toeOut);
}

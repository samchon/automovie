import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";

import { HUMAN_ATTRIBUTE_EFFECTS } from "../../ensemble/internal/HUMAN_ATTRIBUTE_EFFECTS";
import { HumanAttribute } from "../../ensemble/internal/HumanAttribute";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { prepareWalkStation } from "./walkStation";
import { walkTempo } from "./walkTempo";
import { retimeWalk } from "./walkTempo";
import { prepareWalkStationPoint } from "./walkStation";
import { walkStationRests } from "./walkStation";
import { planWalkSteps } from "./walkSteps";
import { walkWindowsEvents } from "./walkWindows";
import { walkTempoStrikes } from "./walkTempo";
import { walkCadenceStrikes } from "./walkCadence";
import { walkTempoEntrainment } from "./walkTempo";
import type { IWalkStationPlan } from "./walkStation";
import type { IWalkTempoClock } from "./walkTempo";
import type { IWalkTempoPlan } from "./walkTempo";
import type { IWalkStepsOpening } from "./walkSteps";
import type { IWalkTempoStrike } from "./walkTempo";
import type { IWalkStepsPlanResult } from "./walkSteps";

/*
 * A stepping plan's timing, the last step of `walk.locomote`: the steps taken a
 * little unevenly in time, called externally, or entrained to a beat track
 * when the walker locks to one. A gait that draws its own tempo keeps a
 * moving station by speed matching.
 *
 * A stride time varies by 3 % in a novice down to 1 % in an expert (the 1 to 3
 * % of healthy adults, Hausdorff; the mapping onto skill is provisional), which
 * each step's own draw carries as the square root of two times that, two
 * independent steps making a stride (`walkTempo`). On a beat track a locked
 * walker lands each strike by its phase correction toward its beat
 * (`walkCadence`, `walkTempo.entrainment`). A cadenced gait keeps its count,
 * its station kept by the length of its steps when it was planned
 * (`walkStation.cadenced`); any other keeps its station by matching the slot's
 * speed (`walkStation`).
 * Parameter context: The walk's context, its station resolved.
 * Parameter planned: The stepping plan on its own clock.
 * Parameter gait: The gait.
 * Parameter clock: The entrained clock already used to plan a timed station, when
 * present.
 * Returns: The plan on its film clock.
 */
export function walkClock(
  context: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  >,
  planned: IWalkTempoPlan,
  gait: IAutoMovieMotionHumanWalkGait,
  clock: IWalkTempoClock | null = walkClockEntrainment(context, planned),
): IWalkStationPlan {
  const tempo: IWalkStationPlan =
    clock !== null
      ? retimeWalk(planned, clock)
      : gait.called === true
        ? planned
        : walkTempo(planned, prepareUnevenness(context, gait), gait.limp);

  // A gait that draws its own tempo keeps its station by matching the slot's speed; a cadenced one keeps its count.
  const station: IAutoMovieMotionHumanFormation.IStation | undefined =
    context.params.station;
  return station === undefined || gait.called === true
    ? tempo
    : prepareWalkStation(
        tempo,
        prepareWalkStationPoint(context, station),
        context.offset,
        walkStationRests(context, station),
      );
}
/*
 * Companions of walkClock.
 */

/*
 * Each step's own draw of its time, by the step's index.
 */
function prepareUnevenness(
  context: Pick<IAutoMovieMotionHumanActionContext, "random" | "skill">,
  gait: IAutoMovieMotionHumanWalkGait,
): (index: number) => number {
  const spread: number =
    Math.SQRT2 *
    HumanSkill.quantity(context.skill, "timing", 0.03, 0.01) *
    (gait.unevenness ?? 1);
  const draws: ReturnType<IAutoMovieMotionHumanActionContext["random"]> =
    context.random("stride");
  return (index: number): number =>
    spread * HumanSkill.normal(draws, 2 * index);
}

interface IWalkClockStepsResult {
  plan: IWalkStepsPlanResult;
  clock?: IWalkTempoClock | null;
}

/*
 * Fit a designated station's film-time travel to the same clock used by the
 * step events and playback. At a fixed step frequency, walkers change step
 * length with speed (https://doi.org/10.1038/s41597-022-01817-1).
 * Parameter context: The resolved walk's cue, discipline and time origin.
 * Parameter input: The step planner's inputs, including any film-time travel.
 * Parameter lead: The requested first swing foot at a standing entry.
 * Returns: The step plan and any cue clock already prepared for it.
 */
export function walkClockSteps(
  context: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  >,
  input: IAutoMovieMotionHumanWalkSteps.IInput,
  lead?: AutoMovieHumanSide,
): IWalkClockStepsResult {
  let plan: IWalkStepsPlanResult = planWalkSteps(input, undefined, undefined, lead);
  const travel: IAutoMovieMotionHumanWalkSteps.IInput["travel"] =
    input.travel;
  if (travel === undefined || context.params.cadence === undefined)
    return { plan };

  const opening: IWalkStepsOpening = plan.opening;
  for (;;) {
    const clock: IWalkTempoClock | null = walkClockEntrainment(context, {
      end: plan.end,
      events: walkWindowsEvents(plan),
    });
    if (clock === null) return { plan, clock };

    // Footprints and pelvis both read the station in film seconds. Fit
    // again if a different strike closes the new plan. The fixed opening
    // and step period keep the shared prefix of each clock identical.
    const start: number = clock.toFilm(opening.end);
    const fitted: IWalkStepsPlanResult = planWalkSteps(
      {
        ...input,
        travel: (t: number): number =>
          travel(clock.toFilm(t + opening.end) - start),
      },
      opening,
      (film: number): number => travel(film - start),
    );
    if (fitted.end === plan.end) return { plan: fitted, clock };
    plan = fitted;
  }
}

/*
 * Read the cue and phase correction for this sequence of heel strikes.
 * Parameter context: The current walk's cue, discipline and time origin.
 * Parameter planned: The nominal action's events and duration.
 * Returns: The two-way film clock, or null when the gait is unlocked.
 */
export function walkClockEntrainment(
  context: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  >,
  planned: Pick<IAutoMovieMotionHumanActionPlan, "end" | "events">,
): IWalkTempoClock | null {
  if (context.params.cadence === undefined) return null;
  const strikes: IWalkTempoStrike[] = walkTempoStrikes(planned);
  const times: number[] | null = walkCadenceStrikes(
    context,
    context.params.cadence,
    strikes,
  );
  return times === null
    ? null
    : (walkTempoEntrainment(
        strikes,
        times.map((time: number): number => time - context.offset),
      ) ?? null);
}

/*
 * The factor a member's fatigue puts on a walk's speed
 * (`HUMAN_ATTRIBUTE_EFFECTS.fatigue.pace`, fresh when absent): 1 for a
 * cadenced gait, which keeps its count, so only a gait that draws its own
 * tempo slows.
 * Parameter context: The walk's context.
 * Parameter gait: The gait.
 * Returns: The factor.
 */
export function walkClockWeary(
  context: IAutoMovieMotionHumanActionContext,
  gait: IAutoMovieMotionHumanWalkGait,
): number {
  return gait.called === true
    ? 1
    : HumanAttribute.prepareEffect(HUMAN_ATTRIBUTE_EFFECTS.fatigue.pace)(
        context.attributes?.fatigue,
        0,
      );
}

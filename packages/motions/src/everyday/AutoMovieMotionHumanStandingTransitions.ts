import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionParams,
  IAutoMovieMotionHumanLexiconPoseParams,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesScaled,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanStep,
} from "../authoring";
import { HUMAN_SEAT_KNEEL_BRIEFLY } from "../internal/ground-contact/posture-presets/HUMAN_SEAT_KNEEL_BRIEFLY";
import { HUMAN_SEAT_KNEEL_SIT } from "../internal/ground-contact/posture-presets/HUMAN_SEAT_KNEEL_SIT";
import { HUMAN_SEAT_TAKE_A_KNEE } from "../internal/ground-contact/posture-presets/HUMAN_SEAT_TAKE_A_KNEE";
import { HUMAN_STANCE_SQUAT_SIT } from "../internal/ground-contact/posture-presets/HUMAN_STANCE_SQUAT_SIT";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";

/** Standing transitions that change the performer's supports. */
export namespace AutoMovieMotionHumanStandingTransitions {
  /**
   * Lower onto the requested knee support and stay down for three seconds.
   *
   * @param context The performer, knee placement and optional kneeling style.
   * @returns The held row of {@link AutoMovieMotionHumanEveryday.kneel}.
   * @throws {AutoMovieMotionHumanRefusal} As the kneeling template refuses.
   * @mechanics delegated
   */
  export function takeAKnee(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPoseParams["takeAKnee"]
    >,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanEveryday.kneel({
      ...context,
      params: { ...context.params, ...HUMAN_SEAT_TAKE_A_KNEE },
    });
  }

  /**
   * Kneel, hold for one second, then rise.
   *
   * @param context The performer, knee placement and optional kneeling style.
   * @returns The returning row of {@link AutoMovieMotionHumanEveryday.kneel}.
   * @throws {AutoMovieMotionHumanRefusal} As the kneeling template refuses.
   * @mechanics delegated
   */
  export function kneelBriefly(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPoseParams["kneelBriefly"]
    >,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanEveryday.kneel({
      ...context,
      params: { ...context.params, ...HUMAN_SEAT_KNEEL_BRIEFLY },
    });
  }

  /**
   * Kneel on both knees, sit back on the heels and hold for three seconds.
   *
   * @param context The performer, leading knee and optional knee placement.
   * @returns The heels-seated row of {@link AutoMovieMotionHumanEveryday.kneel}.
   * @throws {AutoMovieMotionHumanRefusal} As the kneeling template refuses.
   * @mechanics delegated
   */
  export function kneelSit(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPoseParams["kneelSit"]
    >,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanEveryday.kneel({
      ...context,
      params: { ...context.params, ...HUMAN_SEAT_KNEEL_SIT },
    });
  }

  /**
   * Sink into a full squat on raised heels, hold for three seconds and rise.
   *
   * @param context The standing entry, manner and optional balance.
   * @returns The deep row of {@link AutoMovieMotionHumanEveryday.crouch}.
   * @throws {AutoMovieMotionHumanRefusal} As the crouch template refuses.
   * @mechanics delegated
   */
  export function squatSit(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPoseParams["squatSit"]
    >,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanEveryday.crouch({
      ...context,
      params: { ...context.params, ...HUMAN_STANCE_SQUAT_SIT },
    });
  }

  /**
   * Set a lowered, staggered stance with raised palms before an impact.
   *
   * @param context The performer, optional force source, balance and duration.
   * @returns The impact row of {@link AutoMovieMotionHumanEveryday.brace}.
   * @throws {AutoMovieMotionHumanRefusal} As the brace template refuses.
   * @mechanics delegated
   */
  export function braceForImpact(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPoseParams["braceForImpact"]
    >,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanEveryday.brace({
      ...context,
      params: { ...context.params, kind: "impact" },
    });
  }

  /**
   * Steps over a fixed kerb or hurdle and settles with both feet beyond it.
   *
   * Enter standing with both feet planted. Name an obstacle ahead of both
   * toes and within one leg length. Its affordances give the obstacle's near
   * edge, height and depth. The right foot leads by default. Both feet land
   * on the entry floor unless `onto` names a reachable, fixed surface level
   * and square to the heading.
   *
   * The provisional crossing lasts 2.4 s at a hip height of 0.92909 m.
   * Dynamic similarity scales the seconds by the square root of the hip
   * height ratio. Manner scales all five phases by the same factor.
   * `leadToeOff`, `leadContact`, `trailToeOff` and `trailContact` occur
   * at 8%, 42%, 50% and 82% of the action. The cuts to `stand` and
   * `walk` open at `trailContact`.
   *
   * The step command uses 0.10 m of lead clearance based on Patla and Rietdyk
   * (1993) and 0.146 m of trail clearance based on Chou and Draganich (1997).
   *
   * @param context The performer, obstacle, optional lead, manner and landing surface.
   * @returns The standing exit, the four crossing events and the foot plants.
   * @throws {AutoMovieMotionHumanRefusal} `base` for a nonstanding or
   *   unplanted entry, `participant` for an unknown obstacle, `affordance`
   *   for invalid fixed geometry or landing surface, `reach` for an obstacle
   *   outside the stride, or `parameter` for excessive height or depth or
   *   an invalid manner.
   * @see https://doi.org/10.1002/ajpa.1330630105
   * @see https://doi.org/10.1016/0966-6362(93)90042-Y
   * @see https://doi.org/10.1016/S0021-9290(96)00161-3
   * @mechanics delegated
   */
  export function stepOver(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanActionParams["stepOver"]
    >,
  ): IAutoMovieMotionHumanPrepared {
    const {
      obstacle,
      manner,
      ...landing
    }: IAutoMovieMotionHumanActionParams["stepOver"] = context.params;
    const { lead, trail }: IAutoMovieMotionHumanStep.IOverMeasure =
      AutoMovieMotionHumanStep.measureOver(context, { obstacle });
    const phases: IAutoMovieMotionHumanPhases<StepOverInstant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        ...(manner === undefined ? {} : { manner }),
        phases: [
          { name: "prepare", length: DOUBLE_SUPPORT, event: false },
          { name: "leadToeOff", length: lead },
          { name: "leadContact", length: DOUBLE_SUPPORT },
          { name: "trailToeOff", length: trail },
          { name: "trailContact", length: SETTLE },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanStep.over(context, {
        ...landing,
        phases,
        obstacle,
        times: {
          leadToeOff: "leadToeOff",
          leadContact: "leadContact",
          trailToeOff: "trailToeOff",
          trailContact: "trailContact",
        },
      }),
      parts: [],
      interrupts: STEP_OVER_CUTS,
    });
  }
}

type StepOverInstant =
  | "start"
  | "prepare"
  | "leadToeOff"
  | "leadContact"
  | "trailToeOff"
  | "trailContact"
  | "end";

/**
 * Entry and transfer each take 8% of the legacy crossing clock in
 * `everyday/internal/stepOverPath.ts`, which sets the provisional timing.
 */
const DOUBLE_SUPPORT: IAutoMovieMotionHumanPhasesScaled = {
  type: "scaled",
  duration: 0.192,
  by: "hipHeight",
  reference: 0.92909,
};

/** Both feet settle over the final 18% of the nominal crossing. */
const SETTLE: IAutoMovieMotionHumanPhasesScaled = {
  ...DOUBLE_SUPPORT,
  duration: 0.432,
};

/** The trail foot must land before either standing or walking can take over. */
const STEP_OVER_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: { start: "trailContact", end: 1 } },
      {
        target: "walk",
        window: { start: "trailContact", end: 1 },
        blend: "deliberate",
      },
    ],
  });

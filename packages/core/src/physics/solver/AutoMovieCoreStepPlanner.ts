import type { IAutoMovieStepPlanner } from "@automovie/interface";

import type { IStepPlannerSchedule } from "../../internal/step-planner/IStepPlannerSchedule";
import { prepareStepPlannerAt } from "../../internal/step-planner/prepareStepPlannerAt";
import { prepareStepPlannerSchedule } from "../../internal/step-planner/prepareStepPlannerSchedule";
import { prepareStepPlannerSwing } from "../../internal/step-planner/prepareStepPlannerSwing";
import { stepPlannerAngle } from "../../internal/step-planner/stepPlannerAngle";

/**
 * Drift-triggered support placement, precomputed at a fixed rate.
 *
 * Reservations take priority. Direction picks the leading support, cyclic
 * phase breaks ties, and `minimumSupports` prevents unrequested suspension.
 * Construction is O(ticks × limbs); sampling is O(log steps) per limb.
 */
export class AutoMovieCoreStepPlanner implements IAutoMovieStepPlanner {
  /** Every scheduled swing and reservation, ordered by lift time. */
  public get steps(): readonly IAutoMovieStepPlanner.IStep[] {
    return this.plan.schedule;
  }
  /** The schedule and its readers' inputs, prepared during construction. */
  private readonly plan: IStepPlannerSchedule;

  /**
   * Compute the whole schedule, sampling every `1 / rate` seconds.
   *
   * Throws when that period no longer advances the clock at some sample.
   */
  public constructor(input: IAutoMovieStepPlanner.IInput) {
    this.plan = prepareStepPlannerSchedule(input);
  }

  /**
   * Prepare a reader of one support's placement at a time.
   *
   * Each read returns a fresh placement, so the schedule stays unchanged.
   */
  public prepareAt(bone: string): (t: number) => IAutoMovieStepPlanner.IState {
    return prepareStepPlannerAt(this.plan, bone);
  }
}

/** World support placements and explicit scheduling policy. */
export namespace AutoMovieCoreStepPlanner {
  /** Wrap an angle to the signed shortest one, radians, keeping ±π. */
  export function angle(value: number): number {
    return stepPlannerAngle(value);
  }
  /**
   * Prepare a swing between two placements by swing ratio.
   *
   * The placement eases by a quintic smoother; clearance and the peak pitch
   * follow a sine arc. Throws on a negative height.
   */
  export function prepareSwing(
    from: IAutoMovieStepPlanner.IPlacement,
    to: IAutoMovieStepPlanner.IPlacement,
    height: number,
    peakPitch: number = 0,
  ): (ratio: number) => IAutoMovieStepPlanner.IPlacement {
    return prepareStepPlannerSwing(from, to, height, peakPitch);
  }
}

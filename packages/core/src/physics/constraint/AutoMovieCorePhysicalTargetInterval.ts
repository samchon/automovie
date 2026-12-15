import type {
  IAutoMoviePhysicalTargetInterval,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

import { planPhysicalTargetInterval } from "../../internal/physical-target-interval/planPhysicalTargetInterval";
import { preparePhysicalTargetInterval } from "../../internal/physical-target-interval/preparePhysicalTargetInterval";
import { preparePhysicalTargetIntervalFraction } from "../../internal/physical-target-interval/preparePhysicalTargetIntervalFraction";
import { preparePhysicalTargetIntervalSample } from "../../internal/physical-target-interval/preparePhysicalTargetIntervalSample";

/**
 * Shared interval clock and coherent pose/twist sampling for every fitted
 * target owner.
 */
export namespace AutoMovieCorePhysicalTargetInterval {
  /**
   * Retain the completed prefix when an in-interval policy revision changes its
   * future goal.
   */
  export function plan(
    input: IAutoMoviePhysicalTargetInterval.IPlanInput,
    samplePrevious?: (
      t: number,
      selected?: readonly string[],
    ) => Record<string, IAutoMovieSamplePhysicalTarget.IResult>,
  ): IAutoMoviePhysicalTargetInterval.IPlan {
    return planPhysicalTargetInterval(input, samplePrevious);
  }

  /**
   * Prepare the interval's clock, which reads the share of the admitted plan at
   * `t`, preserving both interval endpoints.
   */
  export function prepareFraction(
    plan: IAutoMoviePhysicalTargetInterval.IPlan,
    rate: number,
  ): (t: number) => number {
    return preparePhysicalTargetIntervalFraction(plan, rate);
  }

  /**
   * Prepare every selected bone's interpolation over the plan, which reads their
   * goals at `t`. Derivatives use the same remaining interval as the
   * interpolated world poses.
   */
  export function prepareSample(
    plan: IAutoMoviePhysicalTargetInterval.IPlan,
    rate: number,
    selection?: readonly string[],
  ): (
    t: number,
    selected?: readonly string[],
  ) => Record<string, IAutoMovieSamplePhysicalTarget.IResult> {
    return preparePhysicalTargetIntervalSample(plan, rate, selection);
  }

  /** Rebuild a fitted interval's readers when it is fitted or restored. */
  export function prepare<Plan extends IAutoMoviePhysicalTargetInterval.IPlan>(
    plan: Plan,
    rate: number,
  ): IPrepared<Plan> {
    return preparePhysicalTargetInterval(plan, rate);
  }

  /** One serializable fitted plan and its transient interpolation readers. */
  export interface IPrepared<
    Plan extends IAutoMoviePhysicalTargetInterval.IPlan,
  > {
    /** The fitted plan. */
    plan: Plan;

    /** The share of the plan at a second, as `prepareFraction` reads it. */
    fraction: (t: number) => number;

    /** The bones' goals at a second, as `prepareSample` reads them. */
    sample: (
      t: number,
      selected?: readonly string[],
    ) => Record<string, IAutoMovieSamplePhysicalTarget.IResult>;
  }
}

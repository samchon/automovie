import type {
  IAutoMoviePhysicalTargetInterval,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

import { preparePhysicalTargetSampler } from "../internal/physical-contact-targets/preparePhysicalTargetSampler";

/**
 * Shared interval clock and coherent pose/twist sampling for every fitted
 * target owner.
 */
export namespace AutoMovieEnginePhysicalTargetInterval {
  /**
   * Retain the completed prefix when an in-interval policy revision changes its
   * future goal.
   */
  export function plan(
    input: IAutoMoviePhysicalTargetInterval.IPlanInput,
    samplePrevious?: ReturnType<typeof prepareSample>,
  ): IAutoMoviePhysicalTargetInterval.IPlan {
    const start: number =
      input.previous?.step === input.step
        ? (Math.round(input.time * input.nativeRate) - 1) / input.nativeRate
        : (input.step - 1) / input.rate;
    return {
      step: input.step,
      revision: input.revision,
      start,
      from:
        input.previous?.step === input.step
          ? Object.fromEntries(
              Object.entries(
                (samplePrevious ?? prepareSample(input.previous, input.rate))(start),
              ).map(
                ([bone, goal]: [
                  string,
                  IAutoMovieSamplePhysicalTarget.IResult,
                ]): [string, IAutoMovieRigidTransform] => [bone, goal.pose],
              ),
            )
          : input.previous?.step === input.step - 1
            ? input.previous.targets
            : input.initial,
      targets: input.targets,
    };
  }

  /**
   * Prepare the interval's clock, which reads the share of the admitted plan at
   * `t`, preserving both interval endpoints.
   */
  export function prepareFraction(
    plan: IAutoMoviePhysicalTargetInterval.IPlan,
    rate: number,
  ): (t: number) => number {
    return prepareFractionAt(plan.start, plan.step / rate - plan.start);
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
    const duration = plan.step / rate - plan.start;
    return prepareSamplers(
      plan,
      duration,
      prepareFractionAt(plan.start, duration),
      selection,
    );
  }

  /** Rebuild a fitted interval's readers when it is fitted or restored. */
  export function prepare<Plan extends IAutoMoviePhysicalTargetInterval.IPlan>(
    plan: Plan,
    rate: number,
  ): IPrepared<Plan> {
    const duration = plan.step / rate - plan.start;
    const fraction = prepareFractionAt(plan.start, duration);
    return {
      plan,
      fraction,
      sample: prepareSamplers(plan, duration, fraction),
    };
  }

  /** One serializable fitted plan and its transient interpolation readers. */
  export interface IPrepared<
    Plan extends IAutoMoviePhysicalTargetInterval.IPlan,
  > {
    /** The fitted plan. */
    plan: Plan;

    /** The share of the plan at a second, as `prepareFraction` reads it. */
    fraction: ReturnType<typeof prepareFraction>;

    /** The bones' goals at a second, as `prepareSample` reads them. */
    sample: ReturnType<typeof prepareSample>;
  }

  function prepareFractionAt(start: number, duration: number): (t: number) => number {
    return (t: number): number =>
      Math.max(0, Math.min(1, (t - start) / duration));
  }

  function prepareSamplers(
    plan: IAutoMoviePhysicalTargetInterval.IPlan,
    duration: number,
    fraction: (t: number) => number,
    selection?: readonly string[],
  ): ReturnType<typeof prepareSample> {
    const speed: number = 1 / duration;
    const samplers: readonly ISampler[] = Object.entries(plan.targets)
      .filter(
        ([bone]: [string, IAutoMovieRigidTransform]): boolean =>
          selection === undefined || selection.includes(bone),
      )
      .map(
        ([bone, pose]: [string, IAutoMovieRigidTransform]): ISampler => ({
          bone,
          sample: preparePhysicalTargetSampler(plan.from[bone]!, pose, speed),
        }),
      );
    return (
      t: number,
      selected?: readonly string[],
    ): Record<string, IAutoMovieSamplePhysicalTarget.IResult> => {
      const ratio: number = fraction(t);
      return Object.fromEntries(
        (selected === undefined
          ? samplers
          : samplers.filter(({ bone }) => selected.includes(bone))
        ).map(
          ({
            bone,
            sample,
          }: ISampler): [string, IAutoMovieSamplePhysicalTarget.IResult] => [
            bone,
            sample(ratio),
          ],
        ),
      );
    };
  }

  /** One bone's goal over the plan by its share. */
  interface ISampler {
    bone: string;
    sample: (ratio: number) => IAutoMovieSamplePhysicalTarget.IResult;
  }
}

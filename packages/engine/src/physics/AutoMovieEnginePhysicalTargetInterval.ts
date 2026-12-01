import type {
  IAutoMoviePhysicalTargetInterval,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

import { preparePhysicalTargetSampler } from "./internal/preparePhysicalTargetSampler";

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
  ): IAutoMoviePhysicalTargetInterval.IPlan {
    const start: number =
      input.previous?.step === input.step
        ? (Math.round(input.seconds * input.nativeRate) - 1) / input.nativeRate
        : (input.step - 1) / input.rate;
    return {
      step: input.step,
      revision: input.revision,
      start,
      from:
        input.previous?.step === input.step
          ? Object.fromEntries(
              Object.entries(
                prepareSample(input.previous, input.rate)(start),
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
    const { start } = plan;
    const duration: number = plan.step / rate - start;
    return (t: number): number =>
      Math.max(0, Math.min(1, (t - start) / duration));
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
  ): (t: number) => Record<string, IAutoMovieSamplePhysicalTarget.IResult> {
    const fraction: (t: number) => number = prepareFraction(plan, rate);
    const speed: number = 1 / (plan.step / rate - plan.start);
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
    ): Record<string, IAutoMovieSamplePhysicalTarget.IResult> => {
      const ratio: number = fraction(t);
      return Object.fromEntries(
        samplers.map(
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

import type { IAutoMovieStepPlanner } from "@automovie/interface";

export function prepareRetimePhysicalRecoveryStep(
  step: IAutoMovieStepPlanner.IStep,
): (t: number) => IAutoMovieStepPlanner.IStep {
  /*
   * A step timed from a moment again: its start moved there and its end with it,
   * keeping its duration. A request not yet lifted keeps being timed from now
   * until it lifts, and is timed from its lift-off then.
   * @param step The step.
   * @param seconds The new start, local seconds.
   * @returns A new step; the input is unchanged.
   */
  const duration: number = step.end - step.start;
  return (t: number): IAutoMovieStepPlanner.IStep => ({
    ...step,
    end: t + duration,
    start: t,
  });
}

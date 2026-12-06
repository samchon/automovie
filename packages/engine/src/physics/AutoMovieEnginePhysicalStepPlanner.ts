
import { physicalStepPlannerPlan } from "../internal/step-planner/physicalStepPlannerPlan";/** Plans fixed-step runs and their snapshot cadence. */
export namespace AutoMovieEnginePhysicalStepPlanner {
  /**
   * Plan the steps a dynamic run performs and the steps it snapshots.
   *
   * A run resumed after `start` performs steps `start + 1` through `count`
   * and snapshots after each multiple of the cadence, so a later edit can
   * resume from the last one before it. A fresh run's step-0 snapshot is not
   * listed.
   *
   * @param start Completed steps the run resumes after; 0 for a fresh run.
   * @param count The film's fixed steps, its duration times its rate.
   * @param every The admitted snapshot cadence in fixed steps.
   * @param start Completed steps the run resumes after, a snapshot step of the
   *   previous run; 0 for a fresh run.
   * @param every The admitted snapshot cadence in fixed steps, a positive safe
   *   integer (`IAutoMoviePhysicalSimulationInput.IInput.checkpointEvery`).
   * @returns The step count and the snapshot steps, increasing.
   * @returns The number of steps the run performs and, in increasing order, the
   *   steps after which it snapshots; none when `start` is `count`.
   */
  export function plan(
    start: number,
    count: number,
    every: number,
  ): IResult {
    return physicalStepPlannerPlan(start, count, every);
  }

  /** What one dynamic run steps and snapshots. */
  export interface IResult {
    /** The fixed steps the run performs, its `recomputedSteps`. */
    steps: number;

    /** The completed steps after which it snapshots, increasing. */
    snapshots: number[];
  }
}

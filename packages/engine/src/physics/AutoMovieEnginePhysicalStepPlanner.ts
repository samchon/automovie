/** Plans fixed-step runs and their snapshot cadence. */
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
   * @returns The step count and the snapshot steps, increasing.
   */
  export function plan(
    start: number,
    count: number,
    every: number,
  ): IResult {
    const snapshots: number[] = [];

    // The cadence's first multiple after the resumed step, then one each
    // cadence up to the film's last step.
    for (
      let step: number = (Math.floor(start / every) + 1) * every;
      step <= count;
      step += every
    )
      snapshots.push(step);
    return { steps: count - start, snapshots };
  }

  /** What one dynamic run steps and snapshots. */
  export interface IResult {
    /** The fixed steps the run performs, its `recomputedSteps`. */
    steps: number;

    /** The completed steps after which it snapshots, increasing. */
    snapshots: number[];
  }
}

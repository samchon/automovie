import type { AutoMovieEnginePhysicalStepPlanner } from "../../physics/AutoMovieEnginePhysicalStepPlanner";

export function physicalStepPlannerPlan(
  start: number,
  count: number,
  every: number,
): AutoMovieEnginePhysicalStepPlanner.IResult {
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

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The return's end the planner's own answer asks for: when a trajectory refuses
 * its duration with the least seconds the action needs at its pace, the
 * return (from `release` to `rest`) stretched by that ratio, kept within the
 * action; none for any other refusal, or one the stretch cannot meet.
 * Parameter error: What the trajectory threw.
 * Parameter end: The action's length, seconds.
 * Parameter release: The release, seconds since the start.
 * Parameter rest: The authored rest, seconds since the start.
 * Returns: The stretched rest, seconds since the start, or none.
 */
export function stretched(
  error: unknown,
  end: number,
  release: number,
  rest: number,
): number | undefined {
  if (
    !(error instanceof AutoMovieMotionHumanRefusal) ||
    error.axis !== "duration"
  )
    return undefined;
  const feasible: AutoMovieMotionHumanRefusal["feasible"] = error.feasible;
  if (
    feasible === null ||
    feasible.kind !== "range" ||
    feasible.minimum === null ||
    feasible.minimum <= end
  )
    return undefined;
  const stretch: number =
    release + ((rest - release) * feasible.minimum) / end;
  return stretch <= end ? stretch : undefined;
}

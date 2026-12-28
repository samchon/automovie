import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/**
 * Tell for each body the second up to which nothing changes its movement any more, or infinity.
 *
 * That is the begin of the first of its steps that still has work. What leads loose things counts as
 * open until their run is done, because what they give it can move it.
 *
 * @param loose The requests of the plan, in the numbers that the steps name.
 * @param done Numbers of the steps that need no more work.
 */
export function finishedSeconds(
  { staging, schedule: { seconds }, steps }: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule" | "steps">,
  loose: readonly Pick<AutoMovieKinematicsLooseStopping.ILooseLeg, "request">[],
  done: ReadonlySet<number>,
): Float64Array {
  const finished: Float64Array = new Float64Array(staging.bodies.length).fill(
    Infinity,
  );
  const open = (body: number, moment: number): void => {
    finished[body] = Math.min(finished[body]!, seconds[moment]!);
  };
  for (const [step, { stretches, runs }] of steps.entries()) {
    if (done.has(step)) continue;
    for (const { body, from } of stretches) open(body, from);
    for (const { request, from } of runs)
      AutoMovieKinematicsStagingNaming.bodiesOfRequest(loose[request]!.request).forEach((
      body,
    ) => open(body, from));
  }
  return finished;
}

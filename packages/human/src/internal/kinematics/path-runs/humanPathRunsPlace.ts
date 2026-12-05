import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";


type IPlace = AutoMovieHumanPathRuns.IPlace;

/**
 * A station's run and its normalized place in it: the run whose end it does not pass (the first run before the path, the last past
 * it) and `tau = (s - start) / (end - start)`.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The run index and tau of the limb law's `carry`.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One linear walk over the run ends.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Fewer than two ends are refused.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the run count.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure query coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns two numbers.
 */
export function humanPathRunsPlace(s: number, runs: AutoMovieHumanPathRuns.IRuns): IPlace {
  if (runs.length < 2) throw new Error("a run place needs two run ends");
  let run: number = 0;
  while (run < runs.length - 2 && s > runs[run + 1]!) ++run;
  return { run, tau: (s - runs[run]!) / (runs[run + 1]! - runs[run]!) };
}

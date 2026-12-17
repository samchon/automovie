import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";

/**
 * A station's run and its normalized place in it: the run whose end it does not pass (the first run before the path, the last past
 * it) and `tau = (s - start) / (end - start)`.
 */
export function humanPathRunsPlace(
  s: number,
  runs: AutoMovieHumanPathRuns.IRuns,
): IPlace {
  if (runs.length < 2) throw new Error("a run place needs two run ends");
  let run: number = 0;
  while (run < runs.length - 2 && s > runs[run + 1]!) ++run;
  return { run, tau: (s - runs[run]!) / (runs[run + 1]! - runs[run]!) };
}

type IPlace = AutoMovieHumanPathRuns.IPlace;

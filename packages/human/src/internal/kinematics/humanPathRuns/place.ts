import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";

import type { IRuns } from "./IRuns";

type IPlace = AutoMovieHumanPathRuns.IPlace;

export function place(s: number, runs: IRuns): IPlace {
  if (runs.length < 2) throw new Error("a run place needs two run ends");
  let run: number = 0;
  while (run < runs.length - 2 && s > runs[run + 1]!) ++run;
  return { run, tau: (s - runs[run]!) / (runs[run + 1]! - runs[run]!) };
}

import type { IAutoMovieHumanTrunkGlutealCleft } from "@automovie/interface";
import { AutoMovieHumanTrunkSolve } from "../../../generation/AutoMovieHumanTrunkSolve";

import { PULL } from "./PULL";
import { GROOVE } from "./GROOVE";
import { DECAY } from "./DECAY";

export function at(
  rise: number,
  depth: number,
  cut: IAutoMovieHumanTrunkGlutealCleft.AtCut,
): IAutoMovieHumanTrunkGlutealCleft.AtResult {
  const up: number = Math.max(0, rise);
  const window: (z: number) => number =
    AutoMovieHumanTrunkSolve.prepareWindow(cut[0], cut[1]);

  return AutoMovieHumanTrunkSolve.jet(
    (z: number): number =>
      PULL *
      depth *
      Math.exp(-up / DECAY) *
      Math.exp(-((z / GROOVE) ** 2)) *
      window(z),
  );
}

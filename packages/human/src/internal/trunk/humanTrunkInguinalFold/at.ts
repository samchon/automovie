import type { IAutoMovieHumanTrunkInguinalFold } from "@automovie/interface";
import { AutoMovieHumanTrunkSolve } from "../../../generation/AutoMovieHumanTrunkSolve";

import { PULL } from "./PULL";
import { DECAY } from "./DECAY";

export function at(
  rise: number,
  depth: number,
  soft: number,
  cut: IAutoMovieHumanTrunkInguinalFold.AtCut,
): IAutoMovieHumanTrunkInguinalFold.AtResult {
  const up: number = Math.max(0, rise);
  const window: (z: number) => number =
    AutoMovieHumanTrunkSolve.prepareWindow(cut[0], cut[1]);

  return AutoMovieHumanTrunkSolve.jet((z: number): number => {
    // The flat core's edge runs out at 45 degrees as the height rises.
    const away: number = Math.hypot(z, soft) - soft - up;
    const across: number = (Math.hypot(away, soft) + away) / 2;

    return (
      PULL *
      depth *
      Math.exp(-up / DECAY) *
      Math.exp(-across / DECAY) *
      window(z)
    );
  });
}

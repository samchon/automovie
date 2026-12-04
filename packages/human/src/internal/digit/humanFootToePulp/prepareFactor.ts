import { AutoMovieHumanMonotoneCubic } from "../../../lofting/AutoMovieHumanMonotoneCubic";
import { AutoMovieHumanFootPrior } from "../../../generation/AutoMovieHumanFootPrior";

export function prepareFactor(index: number): (ratio: number) => number {
  const pulp: number = AutoMovieHumanFootPrior.PRIOR.toes[index]!.pulp;

  return AutoMovieHumanMonotoneCubic.prepareInterpolate([
    [0, 1],
    [FROM, 1],
    [AT, pulp],
    [1, pulp],
  ]);
}

/*
 * Share of a toe's line where its pulp starts to widen. Convention.
 */
const FROM: number = 0.5;

/*
 * Share of a toe's line where its pulp reaches its ratio. Convention.
 */
const AT: number = 0.82;

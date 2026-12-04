import { AutoMovieHumanLegPrior } from "../../../generation/AutoMovieHumanLegPrior";

export function coarsest(): number {
  const s: readonly number[] = AutoMovieHumanLegPrior.PRIOR.stations;
  let least: number = Infinity;
  for (let i: number = 1; i < s.length; i++)
    least = Math.min(least, s[i]! - s[i - 1]!);
  return least;
}

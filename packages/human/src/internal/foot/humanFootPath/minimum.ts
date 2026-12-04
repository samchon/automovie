import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanFootPath } from "@automovie/interface";

export function minimum(
  address: IAutoMovieHumanFootPath.IAddress,
  score: IAutoMovieHumanFootPath.MinimumScore,
): IAutoMovieHumanFootPath.IMinimum {
  const sample: (phase: number) => AutoMovieVector3Tuple = AutoMovieEngineLoftPoint.sampler(
    address.chain,
    address.station,
  );
  function at(phase: number): IAutoMovieHumanFootPath.IMinimum {
    const point: AutoMovieVector3Tuple = sample(phase);
    return { phase, point, score: score(point) };
  }
  const pitch: number = (2 * Math.PI) / 64;
  let best: IAutoMovieHumanFootPath.IMinimum = at(0);
  for (let index: number = 1; index < 64; index++) {
    const candidate: IAutoMovieHumanFootPath.IMinimum = at(index * pitch);
    if (candidate.score < best.score) best = candidate;
  }
  let low: number = best.phase - pitch;
  let high: number = best.phase + pitch;
  for (let step: number = 0; step < 40; step++) {
    const a: IAutoMovieHumanFootPath.IMinimum = at(
      low + ((high - low) * (3 - Math.sqrt(5))) / 2,
    );
    const b: IAutoMovieHumanFootPath.IMinimum = at(
      low + ((high - low) * (Math.sqrt(5) - 1)) / 2,
    );
    if (a.score < best.score) best = a;
    if (b.score < best.score) best = b;
    if (a.score < b.score) high = b.phase;
    else low = a.phase;
  }
  return best;
}

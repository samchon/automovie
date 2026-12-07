import type { IAutoMovieCameraIntent } from "@automovie/interface";

import { AutoMovieEngineFramingHeightFraction } from "../../film/AutoMovieEngineFramingHeightFraction";

export function classifyGrammarShotSize(
  frameOccupancy: number,
): IAutoMovieCameraIntent["framing"] {
  if (frameOccupancy <= 0) throw new Error("frameOccupancy must be positive.");
  const logVisibleSubjects: number = -Math.log(frameOccupancy);
  function distance(fraction: number): number {
    return Math.abs(logVisibleSubjects - Math.log(fraction));
  }
  let best: IAutoMovieCameraIntent["framing"] | null = null;
  let bestDistance: number = Infinity;
  for (const framing of Object.keys(
    AutoMovieEngineFramingHeightFraction,
  ) as IAutoMovieCameraIntent["framing"][]) {
    const candidate: number = distance(
      AutoMovieEngineFramingHeightFraction[framing],
    );
    if (candidate < bestDistance) {
      best = framing;
      bestDistance = candidate;
    }
  }
  return best!;
}

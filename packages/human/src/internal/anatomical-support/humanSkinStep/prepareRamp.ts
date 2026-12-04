import { AutoMovieEngineEnvelope } from "@automovie/engine";

export function prepareRamp(): (x: number) => number {
  const smoother: (ratio: number) => number =
    AutoMovieEngineEnvelope.prepareSmoother();
  return (x: number): number => smoother((x + 1) / 2);
}

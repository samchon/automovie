import { AutoMovieEngineEnvelope } from "@automovie/engine";

export function prepareWindow(from: number, to: number): (z: number) => number {
  const span: number = to - from;
  const smoother: (ratio: number) => number =
    AutoMovieEngineEnvelope.prepareSmoother();
  return (z: number): number => 1 - smoother((z - from) / span);
}

import { AutoMovieEngineEnvelope } from "@automovie/engine";

export function prepareCorner(corner: number): (height: number) => number {
  const smooth: (ratio: number) => number =
    AutoMovieEngineEnvelope.prepareSmooth();
  return (height: number): number => smooth(height / corner);
}

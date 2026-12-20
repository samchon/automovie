import { AutoMovieGeometryEnvelope } from "@automovie/geometry";
/** Prepare the Hermite smoothstep between two profile positions. */
export function humanEyelidPrepareSmoothstep(
  a: number,
  b: number,
  smooth: (ratio: number) => number = AutoMovieGeometryEnvelope.prepareSmooth(),
): (x: number) => number {
  const span: number = b - a;
  return (x: number): number => smooth((x - a) / span);
}

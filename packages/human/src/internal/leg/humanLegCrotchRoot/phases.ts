import { AutoMovieHumanLegSampling } from "../../../generation/AutoMovieHumanLegSampling";

export function phases(from: number, to: number): number[] {
  const span: number = to >= from ? to - from : to + 2 * Math.PI - from;
  return Array.from(
    { length: AutoMovieHumanLegSampling.RING },
    (_: unknown, i: number): number =>
      from + (span * i) / (AutoMovieHumanLegSampling.RING - 1),
  );
}

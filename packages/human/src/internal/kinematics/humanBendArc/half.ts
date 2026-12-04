import { AutoMovieEngineConstructionViews } from "@automovie/engine";
import { AutoMovieHumanConstructionView } from "../../../generation/AutoMovieHumanConstructionView";

export function half(
  before: readonly number[],
  joint: readonly number[],
  after: readonly number[],
  radius: number,
): number {
  const points: [number, number, number][] = [before, joint, after].map(
    (point: readonly number[]): [number, number, number] =>
      AutoMovieEngineConstructionViews.point(
        AutoMovieHumanConstructionView.point(point),
      ),
  );
  const first: number[] = points[1]!.map(
    (value: number, index: number): number => value - points[0]![index]!,
  );
  const second: number[] = points[2]!.map(
    (value: number, index: number): number => value - points[1]![index]!,
  );
  const firstLength: number = Math.hypot(...first);
  const secondLength: number = Math.hypot(...second);
  if (firstLength <= 0 || secondLength <= 0 || radius <= 0)
    throw new Error("A joint turn needs positive segments and radius");
  // Match the axis owner's unit-direction arithmetic: raw-vector cross
  // cancellation can otherwise call a tiny admitted turn exactly straight.
  const a: number[] = first.map(
    (value: number): number => value * (1 / firstLength),
  );
  const b: number[] = second.map(
    (value: number): number => value * (1 / secondLength),
  );
  const dot: number = a.reduce(
    (sum: number, value: number, index: number): number =>
      sum + value * b[index]!,
    0,
  );
  const cross: number[] = [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ];
  const angle: number = Math.atan2(Math.hypot(...cross), dot);
  return (15 * radius * angle) / 16;
}

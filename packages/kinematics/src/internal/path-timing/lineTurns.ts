import { AutoMovieGeometryPolynomialRootsOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { collinearPivot } from "./collinearPivot";

/**
 * Where each piece of a curve that keeps one line turns back.
 *
 * Such a piece has the speed `|p|` of one polynomial `p`, its slope along the line, so that
 * the sums of its length are exact on each side of a root of `p`. A piece whose slopes leave
 * the line has no entry.
 */
export function lineTurns(
  { times, coefficients, width }: IAutoMovieStagedCurve,
): readonly (readonly number[] | undefined)[] {
  const turns: (readonly number[] | undefined)[] = [];
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const powers: number[][] = [1, 2, 3].map((power) =>
      Array.from({ length: width }, (_, c) => coefficients[4 * (width * piece + c) + power]!),
    );
    const line: ReturnType<typeof collinearPivot> = collinearPivot(powers);
    if (line === null) continue;
    const span: number = times[piece + 1]! - times[piece]!;
    const [one, two, three] = powers.map((vector) => vector[line.axis]!) as [number, number, number];
    turns[piece] = AutoMovieGeometryPolynomialRootsOperations.quadraticRoots(3 * three, 2 * two, one)
      .filter((root) => 0 < root && root < span)
      .sort((a, b) => a - b);
  }
  return turns;
}

import type { IAutoMoviePopulationLayoutPath } from "@automovie/interface";

import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import type { IPopulationCourse } from "./IPopulationCourse";

/**
 * How many members a course has places for. A course without length has one, and
 * one that the members share has no end of them.
 *
 * The length is the sum of chords that stand off the course by its deviation, so
 * a last member that is short of room by no more than that stands on the end.
 */
export function courseRoom(
  { spacing, along }: Pick<IAutoMoviePopulationLayoutPath, "spacing" | "along">,
  { length, closed }: Pick<IPopulationCourse, "length" | "closed">,
): number {
  if (length === 0) return 1;
  if (spacing === undefined) return Infinity;
  const measured: number =
    ("points" in along ? along.deviation : undefined) ?? DRAWN_DEVIATION;
  const ratio: number = (length + measured) / spacing;
  // Both the addition and the division can round across an integer. A
  // subnormal sum of positive binary64 operands is already exact.
  if (length < Infinity && measured < Infinity && spacing > 0 && spacing < Infinity &&
      (ratio === Infinity || Math.abs(ratio - Math.round(ratio)) <=
        2 * Number.EPSILON * ratio + Number.MIN_VALUE)) {
    const values: bigint[] = finiteBinary64Grid([length, measured, spacing]);
    const gaps: bigint = (values[0]! + values[1]!) / values[2]!;
    return closed ? Math.max(1, Number(gaps)) : Number(gaps + 1n);
  }
  return closed ? Math.max(1, Math.floor(ratio)) : Math.floor(ratio) + 1;
}

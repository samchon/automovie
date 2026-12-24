import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { curveKnots } from "../motion-measuring/curveKnots";
import { cutCurve } from "../motion-measuring/cutCurve";
import { holdsAt } from "../motion-measuring/holdsAt";
import { nameStatement } from "../motion-measuring/nameStatement";
import { sourceCubics } from "../motion-measuring/sourceCubics";

/**
 * The force with which all relations of a site press on it, negative where they pull at it.
 *
 * Each force stands along the normal of its relation. Between two knots their sum is one
 * cubic. While no relation holds the site nothing presses.
 */
export function sourcePress(
  { curves }: IAutoMovieStagedMotion,
  relations: readonly IAutoMovieStagedRelation[],
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const holding = (
    second: number,
    side: AutoMovieCompilerSide,
  ): readonly number[] | IMeasureOpen => {
    const held: readonly IAutoMovieStagedRelation[] = relations.filter((one) =>
      holdsAt(one.interval, second, side),
    );
    const unknown: IAutoMovieStagedRelation | undefined = held.find(
      ({ force }) => force < 0,
    );
    if (unknown)
      return { type: "open", missing: `force of relation ${nameStatement(unknown.statement)}`, halve: false };
    return held.map(({ force }) => force);
  };
  return sourceCubics(
    "N",
    relations.flatMap(({ force, interval: { start, end } }) => [start, end, ...(force < 0 ? [] : curveKnots(curves[force]!, interval))]),
    0,
    (second) => {
      const held: readonly number[] | IMeasureOpen = holding(second, "right");
      if ("type" in held) return held;
      const sum: Float64Array = new Float64Array(4);
      for (const force of held)
        cutCurve(curves[force]!, 1, second).forEach((value, power) => {
          sum[power] = sum[power]! + value;
        });
      return sum;
    },
    (second) => {
      const held: readonly number[] | IMeasureOpen = holding(second, "left");
      if ("type" in held) return held;
      const values: Float64Array = new Float64Array(3);
      return held.reduce((sum, force) => {
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curves[force]!, second, "left", values);
        return sum + values[1]!;
      }, 0);
    },
  );
}

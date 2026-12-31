import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureQuestion } from "../motion-measuring/IMeasureQuestion";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import { measureUnit } from "../motion-measuring/measureUnit";
import { meterSource } from "../motion-measuring/meterSource";
import { sourceMeasure } from "../motion-measuring/sourceMeasure";
import { sourceOpen } from "../motion-measuring/sourceOpen";
import type { IJudgedLeaf } from "./IJudgedLeaf";
import { costMeasure } from "./costMeasure";
import { judgeSource } from "./judgeSource";

/**
 * Prepare a measure that shall lie within bounds, or shall not.
 *
 * It is measured to a quarter of its tolerance. Metres and degrees take that of the staging
 * where none is stated, and any other unit has no answer without one.
 *
 * @param interval All seconds that may be asked for.
 * @param every Require the bound throughout a correction interval.
 */
export function judgeWithin(
  context: IMeasureContext,
  readers: readonly IMeasureReader[],
  { bounds, holds, measure, tolerance: stated }: Extract<IPredicateLeaf, { readonly type: "within" }>,
  interval: IAutoMovieMotionInterval,
  side: AutoMovieCompilerSide,
  every: boolean = false,
): IJudgedLeaf {
  const reader: IMeasureReader = readers[measure]!;
  const { angle, distance, time } = context.staging.staging.tolerance;
  const unit: AutoMovieStagingUnit = measureUnit(context.staging, reader) ??
    "1";
  const own: number | null = stated ??
    (unit === "m" ? distance : unit === "deg" ? angle : null);
  const tolerance: number = own ?? 1;
  // A value that shall not lie within the bounds may do so by the tolerance.
  const question: IMeasureQuestion = {
    ...bounds,
    tolerance: holds ? tolerance : -tolerance,
  };
  const resolution: number = tolerance / 4;
  const source: IMeasureSource =
    own === null
      ? sourceOpen(unit, "tolerance")
      : (sourceMeasure(context, reader, interval, question, resolution) ?? sourceOpen(unit, "a rate of this measure"));
  return judgeSource({
    source: meterSource(source, context.work),
    question,
    resolution,
    every,
    measure,
    side,
    time,
    cost: costMeasure(reader),
    follows: (reader.type === "angle" && reader.about !== null) || (reader.type === "direction" && unit === "deg"),
  });
}

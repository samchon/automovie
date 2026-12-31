import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { Expression } from "./Expression";

/** Endpoint steering angles matching {@link steerWheel} at the two axle locks. */
export function steeringRange(
  lock: Expression,
  wheelbase: Expression,
  offset: Expression,
): readonly [Expression, Expression] {
  const tangent = AutoMovieArchetypeMeasure.tan(lock);
  const correction = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.ratio(offset, wheelbase),
    tangent,
  ]);
  return [
    AutoMovieArchetypeMeasure.atan(
      AutoMovieArchetypeMeasure.ratio(
        AutoMovieArchetypeMeasure.product([-1, tangent]),
        AutoMovieArchetypeMeasure.sum([1, correction]),
      ),
    ),
    AutoMovieArchetypeMeasure.atan(
      AutoMovieArchetypeMeasure.ratio(
        tangent,
        AutoMovieArchetypeMeasure.difference(1, correction),
      ),
    ),
  ];
}

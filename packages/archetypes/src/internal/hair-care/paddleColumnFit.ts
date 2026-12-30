import type { IAutoMovieModelConstraint, IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { paddleCounts } from "./paddleCounts";

/** The distance between the first and last bristles fits the length of the cushion. */
export function paddleColumnFit(
  cushion: number,
  field: readonly number[],
): IAutoMovieModelConstraint<"headLength" | "bristleSpacing"> {
  const longest = field.reduce<IAutoMovieModelDeclaration.IExpression<never>>(
    (most, count) => larger<never>(most, count),
    0,
  );
  return {
    requires: paddleCounts(field),
    terms: { headLength: cushion, bristleSpacing: difference<never>(1, longest) },
    minimum: 0,
    reason: "The longest column of bristles stands on the cushion.",
  };
}

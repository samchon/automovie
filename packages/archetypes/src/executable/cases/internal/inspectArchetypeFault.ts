import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

import { explainArchetypeFaults } from "./explainArchetypeFaults";
import { listArchetypeFaults } from "./listArchetypeFaults";

/**
 * Whether a model with one dimension out of its range is drawn and names it.
 *
 * A value that is no finite number gives nothing to draw, so it only has to be
 * named.
 *
 * @returns One line per finding; empty when the model holds.
 */
export function inspectArchetypeFault(
  result: IAutoMovieResult<
    unknown,
    IAutoMovieError & { readonly segments: readonly (string | number)[] },
    unknown
  >,
  dimension: string,
  value: number,
): string[] {
  const faults = listArchetypeFaults(result);
  return [
    ...(result.value === null && Number.isFinite(value)
      ? [`${dimension} at ${value} is not drawn: ${explainArchetypeFaults(result)}`]
      : []),
    ...(faults.length === 0
      ? [`${dimension} at ${value} is accepted in silence`]
      : faults.some(({ segments }) => segments.includes(dimension))
        ? []
        : [
            `${dimension} at ${value} has another fault: ${explainArchetypeFaults(result)}`,
          ]),
  ];
}

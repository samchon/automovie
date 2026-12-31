import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { WEARER_DEVIATION } from "./WEARER_DEVIATION";
import { familyFinding } from "../family/familyFinding";

/**
 * How far the skin that bears cloth may leave the drawn one, as a dressing states it.
 *
 * @param producer The query that tells a value which is no distance.
 * @param stated Metres. Absent, below 0 or without end: the usual distance.
 */
export function readWearerDeviation(
  producer: string,
  stated: number | undefined,
): {
  readonly value: number;
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
} {
  if (stated === undefined) return { value: WEARER_DEVIATION, warnings: [] };
  if (stated >= 0 && stated < Infinity) return { value: stated, warnings: [] };
  return {
    value: WEARER_DEVIATION,
    warnings: [{
      ...familyFinding(producer, "range", ["deviation"], stated,
        `The skin that bears cloth cannot leave the drawn one by ${stated} m. ${WEARER_DEVIATION} m is taken.`,
        "State a finite distance of at least 0 m.", "a finite distance of at least 0 m"),
      severity: "warning",
    }],
  };
}

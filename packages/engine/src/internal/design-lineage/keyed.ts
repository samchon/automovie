import type { IAutoMovieDesignChange } from "@automovie/interface";

import { designLineageRecord } from "./designLineageRecord";

/*
 * One variant's changes keyed by subject and aspect.
 */
export function keyed(
  changes: readonly IAutoMovieDesignChange[],
): Map<string, IAutoMovieDesignChange> {
  return new Map(
    changes.map(
      (change: IAutoMovieDesignChange): [string, IAutoMovieDesignChange] => [
        designLineageRecord(
          change.subject,
          change.aspect,
        ),
        change,
      ],
    ),
  );
}

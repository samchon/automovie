import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { STEP } from "./STEP";

/**
 * Descend from the preferred fall to the first certified seating span.
 */
export function admittedFall(
  from: IAutoMovieRigidTransform,
  limit: number,
  atFall: (degrees: number) => IAutoMovieRigidTransform,
  admits: (
    from: IAutoMovieRigidTransform,
    to: IAutoMovieRigidTransform,
  ) => boolean,
): number | undefined {
  for (let degrees: number = limit; ; degrees = Math.max(0, degrees - STEP)) {
    if (admits(from, atFall(degrees))) return degrees;
    if (degrees === 0) return undefined;
  }
}

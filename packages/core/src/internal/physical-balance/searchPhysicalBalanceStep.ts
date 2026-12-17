import type { IAutoMovieVector3 } from "@automovie/interface";

import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";
import { PHYSICAL_BALANCE_SETTLED_DISTANCE } from "./PHYSICAL_BALANCE_SETTLED_DISTANCE";
import { preparePhysicalBalanceExcess } from "./preparePhysicalBalanceExcess";

/** Bisect the shortest capturing placement, or return the maximum trial when it misses. */
export function searchPhysicalBalanceStep(
  maximum: number,
  step: (distance: number) => IAutoMovieVector3,
  after: (position: IAutoMovieVector3) => IAutoMovieVector3[],
  xi: IAutoMovieVector3,
): IAutoMovieVector3 {
  function misses(position: IAutoMovieVector3): boolean {
    return preparePhysicalBalanceExcess(after(position))(xi) > 0;
  }
  const longest = step(maximum);
  if (misses(longest)) return longest;
  return step(
    bracketedBisection(
      (distance: number): boolean => misses(step(distance)),
      0,
      maximum,
      PHYSICAL_BALANCE_SETTLED_DISTANCE,
    ),
  );
}

import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import { PHYSICAL_BALANCE_SETTLED_DISTANCE } from "./PHYSICAL_BALANCE_SETTLED_DISTANCE";

/** Bisect the shortest capturing placement, or return the maximum trial when it misses. */
export function searchPhysicalBalanceStep(
  maximum: number,
  step: (distance: number) => IAutoMovieVector3,
  after: (position: IAutoMovieVector3) => IAutoMovieVector3[],
  xi: IAutoMovieVector3,
): IAutoMovieVector3 {
  let near: number = 0;
  let far: number = maximum;
  const longest = step(far);
  if (AutoMovieEnginePhysicalBalance.prepareExcess(after(longest))(xi) > 0) return longest;
  while (far - near > PHYSICAL_BALANCE_SETTLED_DISTANCE) {
    const middle: number = (near + far) / 2;
    if (AutoMovieEnginePhysicalBalance.prepareExcess(after(step(middle)))(xi) <= 0) far = middle;
    else near = middle;
  }
  return step(far);
}

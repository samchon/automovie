import type { AutoMovieHumanSide } from "@automovie/interface";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { sized } from "../../../internal/whole-body/sized";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";

/** The sole of a foot of the person `a` in the air, somewhat to the left, up and ahead of where it stood at the begin. An axis that is not stated is open. */
export function footRaised(side: AutoMovieHumanSide, place: sized.IShift): IAutoMovieMotionPlacing {
  return standsOn({ body: "a", stood: STAGE_START }).footRaised(side, place);
}

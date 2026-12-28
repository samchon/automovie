import type { AutoMovieBodySide } from "@automovie/interface";

import type { sized } from "../../../internal/whole-body/sized";
import { caseStand } from "./caseStand";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";

/** The sole of a foot of the person `a` in the air, somewhat to the left, up and ahead of where it stood at the begin. An axis that is not stated is open. A second shift is added to it. */
export function footRaised(side: AutoMovieBodySide, place: sized.IShift, over?: sized.IShift): IAutoMovieMotionPlacing {
  return caseStand().footRaised(side, place, over);
}

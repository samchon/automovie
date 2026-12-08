import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

import { prepareAbductionRange } from "../../joint-rom/prepareAbductionRange";
import type { SwivelReadingAxis } from "./SwivelReadingAxis";

export function swivelReadingInterval(
  constraint: IAutoMovieJointConstraint,
  axis: SwivelReadingAxis,
): IAutoMovieAngleRange | null {
  return axis === "abduction"
    ? prepareAbductionRange(constraint)(
        constraint.abductionFlexed?.flexion ?? null,
      )
    : constraint[axis];
}

import type {
  IAutoMovieFormationSlotMotion,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";

export function compareFormationSlotCues(
  left: IAutoMovieFormationSlotMotion,
  right: IAutoMovieFormationSlotMotion,
): number {
  return left.start - right.start ||
    compareCodeUnits(left.id, right.id);
}

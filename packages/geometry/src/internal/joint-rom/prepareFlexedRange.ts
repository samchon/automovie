import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

import { prepareFlexedCeiling } from "./prepareFlexedCeiling";
import { prepareFlexedFloor } from "./prepareFlexedFloor";

/**
 * Prepare a joint's admitted interval on an axis that opens with flexion: the
 * axis's interval with the ceiling (`prepareFlexedCeiling`) and the floor
 * (`prepareFlexedFloor`) of that flexion.
 */
export function prepareFlexedRange(
  constraint: IAutoMovieJointConstraint,
  axis: "abduction" | "twist",
): (flexion: number | null) => IAutoMovieAngleRange | null {
  const allowed: IAutoMovieAngleRange | null = constraint[axis];
  const ceiling: ((flexion: number | null) => number) | null =
    prepareFlexedCeiling(constraint, axis);
  const floor: ((flexion: number | null) => number) | null =
    prepareFlexedFloor(constraint, axis);
  if (allowed === null || ceiling === null)
    return (): IAutoMovieAngleRange | null => allowed;
  return (flexion: number | null): IAutoMovieAngleRange | null => {
    const max: number = ceiling(flexion);
    const min: number = floor === null ? allowed.min : floor(flexion);
    return max === allowed.max && min === allowed.min ? allowed : { min, max };
  };
}

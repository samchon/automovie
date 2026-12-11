import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { STAND_SETTLE } from "../locomotion/STAND_SETTLE";
import type { IHumanStandSettle } from "./IHumanStandSettle";
import { prepareRequireStandFloor } from "./prepareRequireStandFloor";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/**
 * Fit the settle inside the hold and admit the entry against that time.
 */
export function prepareStandClock(
  context: IAutoMovieMotionHumanActionContext,
  stand: IHumanStandSettle,
): (duration: number) => number {
  const admit: ReturnType<typeof prepareRequireStandFloor> =
    prepareRequireStandFloor(context, stand);
  return (duration: number): number => {
    HumanMotionBound.above("hold", duration, 0, "s");
    const settle: number = Math.min(STAND_SETTLE, duration);
    const floor: ReturnType<typeof admit> = admit(settle);
    if (!floor.success) requireHumanValidation(floor);
    return settle;
  };
}

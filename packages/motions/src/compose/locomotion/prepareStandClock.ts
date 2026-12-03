import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanStandSettle } from "./IHumanStandSettle";
import { prepareRequireStandFloor } from "./prepareRequireStandFloor";
import { STAND_SETTLE } from "./STAND_SETTLE";

/* Fit the settle inside the hold and admit the entry against that time. */
export function prepareStandClock(
  context: IAutoMovieMotionHumanActionContext,
  stand: IHumanStandSettle,
): (duration: number) => number {
  const admit: ReturnType<typeof prepareRequireStandFloor> =
    prepareRequireStandFloor(context, stand);
  return (duration: number): number => {
    AutoMovieMotionHumanRefusal.Bound.above("hold", duration, 0, "s");
    const settle: number = Math.min(STAND_SETTLE, duration);
    admit(settle);
    return settle;
  };
}

import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRise,
} from "@automovie/interface";

import { balance as riseBalance } from "./balance";
import { compileRise } from "./compileRise";
import { interrupts as riseInterrupts } from "./interrupts";
import { plan as risePlan } from "./plan";

/** Prepare the rise with its planned clock, seat-off events and cuts. */
export function template(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRise.IParams>,
): ReturnType<typeof compileRise> {
  return compileRise(context, risePlan(context), {
    interrupts: riseInterrupts,
    balance: riseBalance,
  });
}

import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanKneel } from "@automovie/interface";

import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { compileEverydayKneel } from "./compileEverydayKneel";
import { KNEEL_BALANCE } from "./KNEEL_BALANCE";
import { KNEEL_INTERRUPTS } from "./KNEEL_INTERRUPTS";

/**
 * Lower onto the requested knee support, hold, and rise if requested.
 */
export function everydayKneel(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams>,
): ReturnType<typeof compileEverydayKneel> {
  return compileEverydayKneel(context, context.params, {
    interrupts: KNEEL_INTERRUPTS,
    yields: UPPER_BODY_YIELDS,
    balance: KNEEL_BALANCE,
  });
}

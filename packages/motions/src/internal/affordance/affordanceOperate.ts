import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperate,
} from "@automovie/interface";

import { balance as operateBalance } from "../arm-targeting/operate/balance";
import { interrupts as operateInterrupts } from "../arm-targeting/operate/interrupts";
import { compileAffordanceOperate } from "./compileAffordanceOperate";

/**
 * Work a mechanism with the chosen hand, then recover.
 */
export function affordanceOperate(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
): ReturnType<typeof compileAffordanceOperate> {
  return compileAffordanceOperate(context, context.params, {
    interrupts: operateInterrupts,
    balance: operateBalance,
  });
}

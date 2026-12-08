import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { balance as operateBalance } from "../arm-targeting/operate/balance";
import { interrupts as operateInterrupts } from "../arm-targeting/operate/interrupts";
import { overlay as operateOverlay } from "../arm-targeting/operate/overlay";

/**
 * Work a mechanism with the chosen hand, then recover.
 */
export function affordanceOperate(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
): IAutoMovieMotionHumanPrepared {
  const motion: IAutoMovieMotionHumanGrip.IOperation =
    AutoMovieMotionHumanGrip.operate(context, context.params);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "operate", length: motion.end, fixed: true, event: false },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: motion,
    parts: [],
    interrupts: operateInterrupts,
    overlay: operateOverlay,
    balance: operateBalance,
    ...(motion.decisive === undefined ? {} : { decisive: motion.decisive }),
  });
}

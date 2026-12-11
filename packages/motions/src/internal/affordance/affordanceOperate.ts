import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { balance as operateBalance } from "../arm-targeting/operate/balance";
import { interrupts as operateInterrupts } from "../arm-targeting/operate/interrupts";
import { overlay as operateOverlay } from "../arm-targeting/operate/overlay";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { prepareGripOperate } from "../grip/gripOperate";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";

/**
 * Work a mechanism with the chosen hand, then recover.
 */
export function affordanceOperate(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const operated: ReturnType<typeof prepareGripOperate> =
    prepareGripOperate(context, context.params);
  const motion: IAutoMovieMotionHumanGrip.IOperation | null = operated.value;
  if (motion === null) return noHumanMotionValue(operated);
  const phases: IAutoMovieMotionHumanPhases<"operate"> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "operate", length: motion.end, fixed: true, event: false },
    ],
  });
  return prepareHumanSupportedAction(context, phases, operated, (base) =>
    AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts: [],
      interrupts: operateInterrupts,
      overlay: operateOverlay,
      balance: operateBalance,
      ...(motion.decisive === undefined ? {} : { decisive: motion.decisive }),
    }),
  );
}

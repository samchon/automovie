import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { stepPrepareWalk } from "../../step/stepPrepareWalk";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the walk result and its own clock to the admitted publication path. */
export function fitMotionWalk(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["walk"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const walk: ReturnType<typeof stepPrepareWalk> = stepPrepareWalk(context, request);
  if (!walk.success && walk.value === null) return { ...walk, value: null };
  const { phases, base }: NonNullable<typeof walk.value> = walk.value!;
  return compose(context, { clocks: [phases], parts: [{ ...walk, value: base }], ...cuts });
}

import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { prepareStepDock } from "../../prepared-tracks/prepareStepDock";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the dock result and its own clock to the admitted publication path. */
export function fitMotionDock(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["dock"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const dock: ReturnType<typeof prepareStepDock<string>> = prepareStepDock(context, request);
  if (!dock.success) return dock;
  const { phases, base }: typeof dock.value = dock.value;
  const placed: ReturnType<typeof compose> = compose(context, { clocks: [phases], parts: [base], ...cuts });
  return dock.warnings === undefined
    ? placed
    : { ...placed, warnings: [...dock.warnings, ...(placed.warnings ?? [])] };
}

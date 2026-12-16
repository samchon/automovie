import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { prepareBaseRopeTraverse } from "../../jump-rope/prepareBaseRopeTraverse";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the ropeTraverse result and its own clock to the admitted publication path. */
export function fitMotionRopeTraverse(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["ropeTraverse"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const course: ReturnType<typeof prepareBaseRopeTraverse> = prepareBaseRopeTraverse(context, request);
  if (course.value === null) return noHumanMotionValue(course);
  const { phases, base }: typeof course.value = course.value;
  return compose(context, { clocks: [phases], parts: [{ ...course, value: base }], ...cuts });
}

import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { prepareSurfaceStroke } from "../../surface-swim/prepareSurfaceStroke";
import type { IFittedStepBinding } from "./IFittedStepBinding";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { fitMotionDuration } from "./fitMotionDuration";

/** Bind the surfaceSwim outcome and its realized clock in native diagnostic order. */
export function fitMotionSurfaceSwim(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["surfaceSwim"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof prepareSurfaceStroke> = prepareSurfaceStroke(
    request,
  );
  return fitMotionDuration<NonNullable<typeof fit.value>>(
    compose,
    context,
    "surface",
    fit,
    (value: NonNullable<typeof fit.value>): number => value.end,
    (value: NonNullable<typeof fit.value>): IFittedStepBinding => ({
      base: prepareHumanPlan({ ...value, base: { kind: "immersed" } }),
      ...cuts,
    }),
  );
}

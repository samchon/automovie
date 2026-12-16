import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { prepareBaseSeatedRide } from "../../rider-placement/riding/prepareBaseSeatedRide";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the seatedRide result and its own clock to the admitted publication path. */
export function fitMotionSeatedRide(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["seatedRide"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const seat: ReturnType<typeof prepareBaseSeatedRide> = prepareBaseSeatedRide(context, request);
  if (seat.value === null) return noHumanMotionValue(seat);
  const { phases, base }: typeof seat.value = seat.value;
  return compose(context, { clocks: [phases], parts: [{ ...seat, value: base }], ...cuts });
}

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareLocomotion } from "../../step/prepareLocomotion";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/** Time a locomotion by the foot schedule it plays. */
export function timeHumanLocomotion(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const prepared: ReturnType<typeof prepareLocomotion> = prepareLocomotion(
    context,
    props,
  );
  if (!prepared.success) return { ...prepared, value: null };
  return {
    ...prepared,
    value: { seconds: prepared.value.end, events: [], uses: [] },
  };
}

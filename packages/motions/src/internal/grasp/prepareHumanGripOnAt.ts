import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanGripOnGrip } from "./IHumanGripOnGrip";
import type { IHumanGripOnHeld } from "./IHumanGripOnHeld";
import { prepareHumanGripBinding } from "./prepareHumanGripBinding";

/** Read the hand and the grasped colliders in the displayed world frame. */
export function prepareHumanGripOnAt(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop"> & Partial<Pick<IAutoMovieMotionHumanActionContext, "subject" | "offset">>,
  body: IAutoMovieMotionHumanBody,
  grip: IHumanGripOnGrip,
  filmTime?: number,
): IAutoMovieResult<(t: number) => IGripSample, IAutoMovieMotionError, null> {
  const bound: ReturnType<typeof prepareHumanGripBinding> =
    prepareHumanGripBinding(context, body, grip, filmTime);
  if (!bound.success) return bound;
  const { frame, place } = bound.value;
  function value(t: number): IGripSample {
    const sampled: ReturnType<typeof frame> = frame(t);
    if (!sampled.success) return sampled;
    return { ...sampled, value: place(sampled.value) };
  }
  return { ...bound, value };
}

type IGripSample = IAutoMovieResult<IHumanGripOnHeld, IAutoMovieMotionError, null>;

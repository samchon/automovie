import type { IAutoMovieMotionHumanStep } from "@automovie/interface";

import type { IHumanWalkWindow } from "../../step/IHumanWalkWindow";
import type { prepareLocomotion } from "../../step/prepareLocomotion";

/** Bind a fitted route to the agreed clock only after the caller's timing checks. */
export interface IMotionLocomotion {
  readonly walk: ReturnType<typeof prepareLocomotion>;
  /** Earlier route errors precede placement findings. Only placement owns new warnings. */
  readonly place: <Instant extends string>(
    window: IHumanWalkWindow<Instant>,
  ) => ReturnType<IAutoMovieMotionHumanStep.IPreparedLocomotion["place"]>;
}

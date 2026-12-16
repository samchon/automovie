import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/**
 * Identify placement-owned getters without probing arbitrary template inputs.
 * Each binding lives with its context and stores no motion or read result.
 */
export const HUMAN_SETTLEMENT_OBSERVERS: WeakMap<
  IAutoMovieMotionHumanActionContext,
  () => undefined
> = new WeakMap();

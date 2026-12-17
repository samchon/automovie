import type { IFixedMotionPlacement } from "./IFixedMotionPlacement";
import type { ISummaryMotionPlacement } from "./ISummaryMotionPlacement";

/** Choose how to publish a plan after its actual span is known. */
export type IMotionPlacement = ISummaryMotionPlacement | IFixedMotionPlacement;

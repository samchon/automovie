import type { IMotionFeaturePromise } from "../feature/IMotionFeaturePromise";

type Lengths = NonNullable<IMotionFeaturePromise.IBodyRange["per"]>;

/** A bound counts breadths of the first performer's hand, so it asks the same of a body of any size. */
export const HAND_BREADTHS: Lengths = { measures: ["handBreadth"] };

/** A bound counts lengths of the first performer's hand, from the wrist to the middle fingertip. */
export const HANDS: Lengths = { measures: ["hand"] };

/**
 * Metres the neck of an adult stands at least over the hips; on the average body it is
 * half a metre. A trunk that leans by an angle carries the neck this far times its sine.
 */
export const NECK_OVER_HIPS: number = 0.4;

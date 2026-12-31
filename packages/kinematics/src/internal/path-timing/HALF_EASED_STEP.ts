import type { IEasedStep } from "./IEasedStep";
import { easedThirds } from "./easedThirds";

/** Pure mathematical constant for the centred eased step (`peak = 0.5`). */
export const HALF_EASED_STEP: IEasedStep = Object.freeze(
  easedThirds(0.5, (7 - Math.sqrt(17)) / 16),
);

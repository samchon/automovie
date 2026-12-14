import type { IMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import type { ILiveLaneSpan } from "./ILiveLaneSpan";

export interface ILaneSpan extends ILiveLaneSpan {
  readonly position: readonly IMotionKeyFraction[];
  readonly rates: readonly IMotionKeyFraction[];
}

import type { IMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import type { ILaneInput } from "./ILaneInput";
import type { ILiveLane } from "./ILiveLane";

export interface ILane extends ILaneInput, ILiveLane {
  readonly positions: readonly IMotionKeyFraction[];
  readonly slopes: readonly IMotionKeyFraction[];
}

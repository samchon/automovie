import type { IMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import type { IMotionKeyLocation } from "./IMotionKeyLocation";

export interface IMotionKeyClock {
  readonly times: readonly number[];
  readonly spans: readonly IMotionKeyFraction[];
  locate(t: number): IMotionKeyLocation;
}

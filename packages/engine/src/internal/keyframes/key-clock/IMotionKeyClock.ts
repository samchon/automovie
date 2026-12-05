import type { IMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import type { IMotionKeyLocation } from "./IMotionKeyLocation";

/** Key times, their spans and the locator of a time among them. */
export interface IMotionKeyClock {
  readonly times: readonly number[];
  readonly spans: readonly IMotionKeyFraction[];
  locate(t: number): IMotionKeyLocation;
}

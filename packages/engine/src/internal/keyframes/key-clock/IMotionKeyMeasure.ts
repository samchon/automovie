import type { IMotionKeyLocation } from "./IMotionKeyLocation";

/** Readers of a value and of an incoming or outgoing rate at a location. */
export interface IMotionKeyMeasure<Value, Rate> {
  value(at: IMotionKeyLocation): Value;
  rate(at: IMotionKeyLocation, incoming: boolean): Rate;
}

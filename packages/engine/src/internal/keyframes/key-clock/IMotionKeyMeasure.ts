import type { IMotionKeyLocation } from "./IMotionKeyLocation";

export interface IMotionKeyMeasure<Value, Rate> {
  value(at: IMotionKeyLocation): Value;
  rate(at: IMotionKeyLocation, incoming: boolean): Rate;
}

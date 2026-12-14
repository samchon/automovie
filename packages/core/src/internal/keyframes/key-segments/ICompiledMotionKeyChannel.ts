import type { IMotionKeyMeasure } from "../prepareMotionKeyClock";

export interface ICompiledMotionKeyChannel<
  Value,
  Rate,
  Prepared,
> extends IMotionKeyMeasure<Value, Rate> {
  readonly prepared: Prepared;
}

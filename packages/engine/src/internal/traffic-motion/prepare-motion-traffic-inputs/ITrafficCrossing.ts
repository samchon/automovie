import type { ITrafficSpan as IPrepareMotionTrafficInputsTrafficSpan } from "./ITrafficSpan";

export interface ITrafficCrossing {
  readonly spans: readonly IPrepareMotionTrafficInputsTrafficSpan[];
  readonly priority: boolean;
}

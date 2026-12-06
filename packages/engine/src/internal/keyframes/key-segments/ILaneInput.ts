import type { Axis } from "./Axis";
import type { Interpolation } from "./Interpolation";

export interface ILaneInput {
  readonly values: readonly number[];
  readonly interpolation: readonly Interpolation[];
  readonly axis?: Axis;
}

import type { AutoMovieModelUnit } from "@automovie/interface";

export interface IModelMeasure {
  readonly value: number;
  /** A bare literal can take the other operand's unit in a sum. */
  readonly unit?: AutoMovieModelUnit;
}

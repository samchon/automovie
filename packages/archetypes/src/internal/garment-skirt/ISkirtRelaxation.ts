import type { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";

/** Displacement before relaxation, and the fraction taken on that contact branch. */
export interface ISkirtRelaxation {
  readonly active: readonly Contact.ISupport[];
  readonly delta: Float64Array;
  readonly fraction: number;
}

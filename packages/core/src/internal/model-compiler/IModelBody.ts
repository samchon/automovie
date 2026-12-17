import type { IAutoMovieCombinePhysicalMassProperties } from "@automovie/interface";

/** The mass of one published part in its model's space. */
export interface IModelBody extends IAutoMovieCombinePhysicalMassProperties.IPart {
  /** The published part's id. */
  readonly id: string;
}

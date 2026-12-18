import type { IAutoMovieCompiledModel } from "@automovie/interface";

import type { IModelBody } from "./IModelBody";

/** How a model's mass divides over its published parts. */
export interface IModelWeight {
  /** Mass of the declared parts and lines without nested models, kilograms. */
  readonly own: number;

  /** Each published part's mass, weightless solids and nested models' too. */
  readonly masses: Readonly<Record<string, number>>;

  /** The mass of each published part that has any, nested models' too. */
  readonly bodies: readonly IModelBody[];

  /** Total mass, centre and inertia. */
  readonly properties: IAutoMovieCompiledModel.IMassProperties;
}

import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IModelBladePlace } from "./IModelBladePlace";

/** The places of a foliage's blades and the frame they are given in. */
export interface IModelBladePlaces {
  /** The foliage's frame in the model. */
  readonly frame: IAutoMovieRigidTransform;

  /** One entry per blade. */
  readonly places: readonly IModelBladePlace[];

  /** Metres per unit the blade is measured in. */
  readonly scale: number;
}

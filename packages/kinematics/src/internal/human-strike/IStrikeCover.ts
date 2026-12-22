import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IBodyMount } from "../body-solve/IBodyMount";

/** A limb that stands in the way of a blow. */
export interface IStrikeCover {
  /** The surface that the blow meets, its +Y outward, where the reference holds the limb. */
  readonly frame: IAutoMovieRigidTransform;
  readonly mount: IBodyMount;
}

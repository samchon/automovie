import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieCorePhysicalSwingReference } from "../../physics/dynamics/AutoMovieCorePhysicalSwingReference";

export interface IPhysicalSwingReferenceComposeLink {
  parent: string;
  child: string;
  compute: (
    moment: AutoMovieCorePhysicalSwingReference.IInput,
  ) => IAutoMovieRigidTransform[];
}

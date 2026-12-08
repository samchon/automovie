import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieEnginePhysicalSwingReference } from "../../physics/AutoMovieEnginePhysicalSwingReference";

export interface IPhysicalSwingReferenceComposeLink {
  parent: string;
  child: string;
  compute: (moment: AutoMovieEnginePhysicalSwingReference.IInput) => IAutoMovieRigidTransform[];
}

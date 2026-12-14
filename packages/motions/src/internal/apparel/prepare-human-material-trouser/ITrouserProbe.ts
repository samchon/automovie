import { AutoMovieCorePhysics } from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ShapeContact } from "./ShapeContact";

/** One native shin, foot or toe solid bound to its bone's slot. */
export interface ITrouserProbe {
  bone: string;
  id: string;
  slot: number;
  local: IAutoMovieRigidTransform;
  prepared: ShapeContact;
  segment: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance>;
  corners: IAutoMovieVector3[];
}

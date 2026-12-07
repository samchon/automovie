import type {
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISockFaceProbe } from "../ISockFaceProbe";

/** One native shin, foot or toe solid bound to its bone's slot. */
export interface ISockProbe extends ISockFaceProbe {
  /** The limb part the solid belongs to. */
  part: "shin" | "foot" | "toe";

  /** The bone carrying the solid. */
  bone: AutoMovieHumanoidBone;

  /** The solid's collider ID. */
  id: string;

  /** The bone's slot in the shared placement. */
  slot: number;

  /** The solid's placement in its bone's frame. */
  local: IAutoMovieRigidTransform;

  /** A point inside the solid, in its bone's frame. */
  interior: IAutoMovieVector3;
}

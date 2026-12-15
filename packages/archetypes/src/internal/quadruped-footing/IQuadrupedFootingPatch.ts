import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";

/**
 * A support plane prepared against one part's solid.
 */
export interface IQuadrupedFootingPatch {
  /** The authored plane. */
  plane: AutoMovieArchetypeQuadrupedFooting.IPlane;

  /** The frame that turns the plane level about its origin. */
  frame: IAutoMovieTransform;

  /** The part's signed clearance above the plane at a rigid pose, metres. */
  clearance: (pose: IAutoMovieRigidTransform) => number;

  /** How far a loaded sole may sink into the plane, metres. */
  depth: number;
}

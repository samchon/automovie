import type {
  IAutoMovieMeshContact,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

/** Pose-dependent contact fields and the hinge corrections baked at rest. */
export interface IHumanImplicitContact {
  contact: IAutoMovieMeshContact | null;
  targets: IAutoMovieMeshMorphTarget[];
}

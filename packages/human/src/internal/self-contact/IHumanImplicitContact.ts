import type {
  IAutoMovieMeshContact,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IHumanContactMiss } from "./IHumanContactMiss";

/** Pose-dependent contact fields and the hinge corrections baked at rest. */
export interface IHumanImplicitContact {
  contact: IAutoMovieMeshContact | null;
  targets: IAutoMovieMeshMorphTarget[];

  /**
   * Spans left unresolved by the contact bake, by joint and increasing angle.
   * Includes estimated onset errors and intervals with no interior sample. An empty
   * list gives no guarantee between the angles that were sampled.
   */
  missed?: readonly IHumanContactMiss[];
}

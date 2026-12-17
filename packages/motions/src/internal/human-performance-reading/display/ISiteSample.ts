import type {
  IAutoMovieArchetypeError,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ContactPoint } from "./ContactPoint";

/** A support site's data sampled in one displayed frame. */
export interface ISiteSample {
  readonly frame: IAutoMovieRigidTransform;
  readonly geometry: ContactPoint["geometry"];
  /** Model-wide articulation findings shared by every site in this sample. */
  readonly diagnostics?: readonly IAutoMovieArchetypeError[];
}

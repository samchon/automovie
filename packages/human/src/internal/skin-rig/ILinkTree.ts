import type {
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
} from "@automovie/interface";

/** What of a rig says which link hangs on which. */
export interface ILinkTree {
  /** Every link. */
  readonly links: readonly Pick<IAutoMovieRigLink, "id">[];

  /** The joints between them. Absent, none. */
  readonly joints?: readonly Pick<IAutoMovieRigJoint, "parent" | "child">[];
}

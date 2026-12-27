import type {
  IAutoMovieMeshSkin,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import type { IHumanContactBakeJob } from "./IHumanContactBakeJob";

/**
 * Immutable shared mesh, rig and job state required to evaluate any hinge
 * flexion angle independently of previous samples.
 */
export interface IHumanContactBakeContext {
  readonly positions: ArrayLike<number>;
  readonly normals: ArrayLike<number> | null;
  readonly indices: ArrayLike<number> | null;
  readonly skin: IAutoMovieMeshSkin;
  readonly carriers: readonly string[];
  readonly vertexRegions: ArrayLike<number>;
  readonly clearance: number;
  readonly rig: IAutoMovieSkinRig;
  readonly jobs: readonly IHumanContactBakeJob[];
}

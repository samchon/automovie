import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { prepareHumanExpression } from "./prepareHumanExpression";

/** What the correctives of mixed expressions read (`prepareHumanMixTargets`). */
export interface IHumanMixTargetInput {
  /** The bound skin at rest in metres with every target there is. */
  mesh: IAutoMovieMesh;
  skeleton: IAutoMovieSkeleton;
  restBones: readonly IAutoMovieResolvedBone[];
  resolve: (pose: IAutoMoviePose) => readonly IAutoMovieResolvedBone[];
  follow: (pose: IAutoMoviePose) => IAutoMoviePose;
  express: ReturnType<typeof prepareHumanExpression>;

  /** Expressions that move joints alone and have no target of their own. */
  channels: readonly string[];

  /** The first coincident copy of each vertex. */
  coincident: Int32Array;

  /** The vertices that an expression can move. */
  vertices: Iterable<number>;

  /** One for each vertex whose folds count, and 0 for those that are never seen. */
  seen: Uint8Array;

  /** One for each vertex that keeps its place, as the edges of the lips do. */
  held: Uint8Array;

  shape: ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape>;
}

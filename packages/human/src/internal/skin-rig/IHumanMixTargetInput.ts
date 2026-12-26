import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanSkinPoser } from "./IHumanSkinPoser";

/** What the correctives of mixed expressions read (`prepareHumanMixTargets`). */
export interface IHumanMixTargetInput {
  /** Greatest error of a point of the drawn skin that is allowed, metres. */
  accuracy: number;

  /** The bound skin at rest in metres with every target there is. */
  mesh: IAutoMovieMesh;

  /** Its rig, with a channel for every expression. */
  rig: IHumanSkinPoser;

  /** Expressions that move joints alone and have no target of their own. */
  channels: readonly string[];

  /** The vertices that an expression can move. */
  vertices: Iterable<number>;

  /** One for each vertex whose folds count, and 0 for those that are never seen. */
  seen: Uint8Array;

  /** One for each vertex that keeps its place, as the edges of the lips do. */
  held: Uint8Array;

  /**
   * The vertex across the median plane from each one (`pairHumanSides`). With them a mixture is
   * reflected from the one of the other side, where each expression alone moves the skin as the
   * reflection of its partner. Without them every mixture is solved.
   */
  partners?: Int32Array;

  shape: ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape>;
}

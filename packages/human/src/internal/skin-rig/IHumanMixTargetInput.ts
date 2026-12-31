import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanSkinPoser } from "./IHumanSkinPoser";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";

/** What the correctives of mixed expressions read (`prepareHumanMixTargets`). */
export interface IHumanMixTargetInput {
  /** Greatest error of a point of the drawn skin that is allowed, metres. */
  accuracy: number;

  /** The bound skin at rest in metres with every target there is. */
  mesh: IAutoMovieMesh;

  /** The same rest positions rounded for the stored skin, borrowed read-only. */
  restPositions?: Float32Array;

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
   * The vertex across the median plane from each one (`pairHumanSides`).
   * Paired halves can share rigid placement where the channels do not
   * move joints. Each side still solves its own opening.
   */
  partners?: Int32Array;

  shape: ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape>;

  /** Share of a posed change that the skin blend cannot reproduce at this row. */
  onMiss?: (vertex: number, share: number) => void;

  /** Optional sub-stage profiler for mix-target mirror reuse and solve counts. */
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void;
}

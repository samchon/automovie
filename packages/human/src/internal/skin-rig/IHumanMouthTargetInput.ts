import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieHumanFace, IAutoMovieMeshMorphTarget } from "@automovie/interface";

import type { IHumanLipSeal } from "./IHumanLipSeal";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";

/** What the mouth's own correctives read (`prepareHumanMouthTargets`). */
export interface IHumanMouthTargetInput {
  /** Greatest error of a point of the drawn skin that is allowed, metres. */
  accuracy: number;

  seal: IHumanLipSeal;

  /** Declared motion strengths, including subthreshold differences between sides. */
  gains?: IAutoMovieHumanFace["gains"];

  /** The skin at rest, metres. */
  positions: ArrayLike<number>;

  /**
   * The vertex across the median plane from each one (`pairHumanSides`). With them a corrective of
   * expressions whose reflections are solved already is reflected in place of a second solve.
   * Without them every corrective is solved.
   */
  partners?: Int32Array;

  /** Expressions without a jaw motion, each with its indices and normals. */
  face: readonly IAutoMovieMeshMorphTarget[];

  shape: ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape>;

  /** The opening jaw. Omitted for a head whose jaw does not open. */
  jaw?: {
    /** The opening's corrective, which weighs the flexion over `full`. */
    corrective: IAutoMovieMeshMorphTarget;

    /** Flexion at the whole opening and at the joint's limit, degrees. */
    full: number;
    limit: number;

    /**
     * Pose the skin at a flexion in degrees under weighed targets. When `subset` is
     * omitted, every vertex is written into a fresh buffer that the caller owns.
     * When `subset` is given, only those vertices are skinned into a scoped buffer,
     * `ensure` populates the normal-fan halo around `moved` vertices before shading,
     * and `at` reads any posed vertex. `turnBack` carries a shift in the pose before
     * the skin's turn.
     */
    pose: {
      (
        flexion: number,
        targets: readonly (readonly [target: IAutoMovieMeshMorphTarget, weight: number])[],
        subset?: Int32Array,
      ): IPosed;
      /**
       * Bind a fixed set of vertices for repeated flexions. Each target keeps its
       * sparse indices throughout this calculation. Its weight and deltas may vary.
       */
      prepare?(subset: Int32Array): (
        flexion: number,
        targets: readonly (readonly [target: IAutoMovieMeshMorphTarget, weight: number])[],
      ) => IPosed;
    };
  };

  /** Optional sub-stage profiler for lip parting, closure and jaw refinement. */
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void;

  /** Consecutive jaw samples in degrees whose interior separation is unbounded by the pose reader. */
  onUnresolvedClosure?: (angles: readonly number[], tolerance: number) => void;
}

interface IPosed {
  skin: Float64Array;
  turnBack: (v: number, shift: readonly number[], out: number[]) => void;
  ensure?: (moved: Iterable<number>) => void;
  at?: (v: number, out: number[]) => void;
}

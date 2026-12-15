import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompileAttach,
  IAutoMovieCorePerformShotGateContext,
  IAutoMovieCoupleObjects,
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
  IAutoMovieScene,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";


/** Type-only props owned by the engine film's named operations. */
export namespace AutoMovieCoreFilmTypes {
  /** Staged inputs for framing one gated camera subject. */
  export type ICreatePerformShotSubjectFramerContext = Pick<
    IAutoMovieCorePerformShotGateContext,
    | "nodePositions"
    | "formationById"
    | "formationPoints"
    | "skeleton"
    | "targetAt"
  > &
    IStagedFramerNodes;

  /** The staged scene a subject framer reads node placements from. */
  export interface IStagedFramerNodes {
    /** The admitted node placements. */
    staged: IFramerScene;
  }

  /** The staged scene's node list, the only part a framer reads. */
  export interface IFramerScene {
    /** Staged scene whose nodes carry the admitted placements. */
    scene: Pick<IAutoMovieScene, "nodes">;
  }

  /** Staged inputs for reading an already-gated target at shot opening. */
  export type IResolvedPerformShotPointContext = Pick<
    IAutoMovieCorePerformShotGateContext,
    "targetAt" | "nodePositions" | "formationPoints"
  >;

  /** The attachment props with an optional prepared parent rig. */
  export interface ICompileAttachProps extends IAutoMovieCompileAttach.IProps {
    /**
     * Explicit immutable snapshot of this exact parent rig and clinical
     * mappings, kept unchanged throughout the bake. Omission preserves raw full
     * FK.
     */
    poseResolution?: IAutoMovieSkeletonPoseResolution.IRig;
  }

  /** The coupling props with an optional parent-rig preparer. */
  export interface ICoupleObjectsProps extends IAutoMovieCoupleObjects.IProps {
    /**
     * Prepare unchanged parent rig inputs for demanded attachment FK; omitted,
     * preserve the raw baker's full live admission.
     */
    prepareRig?: (
      skeleton: IAutoMovieSkeleton,
      jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
      restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
      topology?: IAutoMovieSkeletonTopology,
    ) => IAutoMovieSkeletonPoseResolution.IRig;
  }
}

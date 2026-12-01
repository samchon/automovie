import type {
  IAutoMovieJointAxes,
  IAutoMovieJointLimitRotation,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieEngineMotionRetargetChainsPelvis } from "./IAutoMovieEngineMotionRetargetChainsPelvis";
import type { IAutoMovieEngineMotionRetargetChainsForward } from "./IAutoMovieEngineMotionRetargetChainsForward";
import type { IAutoMovieEngineMotionRetargetChainsInverse } from "./IAutoMovieEngineMotionRetargetChainsInverse";
import type { IAutoMovieEngineMotionRetargetChainsPlant } from "./IAutoMovieEngineMotionRetargetChainsPlant";

/** Retargeting by named chains between any two skeletons. */
export namespace IAutoMovieEngineMotionRetargetChains {
  /** One bone of a skeleton, parents before children. */
  export interface IBone {
    /** The bone's id. */
    id: string;

    /** Its parent's id; null for a root. */
    parent: string | null;

    /** Its rest placement in its parent's frame, metres. */
    rest: IAutoMovieRigidTransform;

    /** Its clinical axes; the default axes when absent. */
    axes?: IAutoMovieJointAxes;

    /** The rotations it may take; free when absent. */
    limit?: IAutoMovieJointLimitRotation;
  }

  /** A chain's bones in one skeleton, root to tip, at least one. */
  export interface IChain {
    /** The chain's name, shared by both skeletons. */
    name: string;

    /** The source's bones. */
    source: readonly string[];

    /** The target's bones. */
    target: readonly string[];

    /** Whether its bones may lengthen to keep the source's reach; false absent. */
    stretch?: boolean;
  }

  /** A pose of a skeleton. */
  export interface IPose {
    /** Each bone's local frame by id. */
    bones: Readonly<Record<string, IAutoMovieRigidTransform>>;
  }

  /** One operation of the stack. */
  export type IOperation =
    | IAutoMovieEngineMotionRetargetChainsPelvis
    | IAutoMovieEngineMotionRetargetChainsForward
    | IAutoMovieEngineMotionRetargetChainsInverse
    | IAutoMovieEngineMotionRetargetChainsPlant;

  /** Two skeletons and how one's motion becomes the other's. */
  export interface IProps {
    /** The source skeleton's bones. */
    source: readonly IBone[];

    /** The target skeleton's bones. */
    target: readonly IBone[];

    /** The chains. */
    chains: readonly IChain[];

    /** The operations, run in order. */
    operations: readonly IOperation[];

    /** The source's pose at a clip second. */
    pose: (seconds: number) => IPose;

    /** The clip's length, seconds, positive. */
    duration: number;

    /** Keys a second planted tips are found at, hertz; 60 when absent. */
    rate?: number;
  }

  /** One planted span. */
  export interface IPlanted {
    /** The chain. */
    chain: string;

    /** Where it is held, world metres. */
    point: IAutoMovieVector3;

    /** The clip second it begins. */
    from: number;

    /** The clip second it ends. */
    to: number;
  }

  /** A retargeted motion. */
  export interface IPrepared {
    /** The target's pose at a clip second. */
    at: (seconds: number) => IPose;

    /** The planted spans in time order. */
    plants: readonly IPlanted[];

    /** Each inverse chain's greatest miss over the keys, metres. */
    residuals: Readonly<Record<string, number>>;
  }

  /** Why a retarget is refused. */
  export type RefusalKind = "bones" | "chains" | "operations" | "reach";
}

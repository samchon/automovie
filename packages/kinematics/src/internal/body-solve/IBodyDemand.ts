import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBodyHold } from "./IBodyHold";

/** What one instant asks of the body, read from the reference. */
export interface IBodyDemand {
  /** The world frame of the reference pose, with what the layers add to it. */
  readonly root: IAutoMovieRigidTransform;
  readonly joints: readonly IAutoMovieJointPose[];
  /** The reference before any layer adds to it. A layer earns no excess of its own. */
  readonly stated: {
    readonly root: IAutoMovieRigidTransform;
    readonly joints: readonly IAutoMovieJointPose[];
  };
  readonly holds: readonly IBodyHold[];
  /** The limbs that travel in joint angles towards or from a goal. */
  readonly loose: ReadonlySet<AutoMovieHumanLimb>;
  /** The joints that must be within their range whatever the reference does. */
  readonly judged: ReadonlySet<AutoMovieHumanoidBone>;
  /** The feet that touch nothing. */
  readonly unloaded: ReadonlySet<AutoMovieHumanoidBone>;
  /** The area that bears the body, null without a bearing point. */
  readonly support: IBodyDemand.ISupport | null;
  /** Whether no contact bears the body, so that its mass centre keeps its path. */
  readonly airborne: boolean;
}

/** Companion types of {@link IBodyDemand}. */
export namespace IBodyDemand {
  export interface ISupport {
    readonly edges: readonly IEdge[];
    /** The lowest and the highest bearing point. */
    readonly floor: number;
    readonly height: number;
    /** Whether the body stands on both feet and nothing else, where it must not need a step. */
    readonly standing: boolean;
  }

  /** The mass centre `c` is over the support where `dot(normal, c) <= offset`. */
  export interface IEdge {
    readonly normal: IAutoMovieVector3;
    readonly offset: number;
  }
}

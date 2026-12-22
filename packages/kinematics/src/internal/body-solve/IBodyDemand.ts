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
  /** The world frame of the reference pose. */
  readonly root: IAutoMovieRigidTransform;
  readonly joints: readonly IAutoMovieJointPose[];
  readonly holds: readonly IBodyHold[];
  /** The limbs that travel in joint angles towards or from a goal. */
  readonly loose: ReadonlySet<AutoMovieHumanLimb>;
  /** The joints that must be within their range whatever the reference does. */
  readonly judged: ReadonlySet<AutoMovieHumanoidBone>;
  /** The area that bears the body and its greatest height, null without a bearing point. */
  readonly support: { readonly edges: readonly IBodyDemand.IEdge[]; readonly height: number } | null;
  /** Whether no contact bears the body, so that its mass centre keeps its path. */
  readonly airborne: boolean;
}

/** Companion types of {@link IBodyDemand}. */
export namespace IBodyDemand {
  /** The mass centre `c` is over the support where `dot(normal, c) <= offset`. */
  export interface IEdge {
    readonly normal: IAutoMovieVector3;
    readonly offset: number;
  }
}

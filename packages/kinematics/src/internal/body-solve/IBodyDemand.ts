import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBodyHold } from "./IBodyHold";
import type { IBodyLoad } from "./IBodyLoad";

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
  /**
   * The area that bears the body, null without a bearing point. A hand that is
   * closed around something fixed bears any moment, so then there is none either.
   */
  readonly support: IBodyDemand.ISupport | null;
  /** Whether no contact bears the body, so that its mass centre and its turning keep their course. */
  readonly airborne: boolean;
  /** The ground that a part bears on, null without one. Every other part stays over it. */
  readonly ground: IAutoMovieRigidTransform | null;
  /** The other bodies whose weight this one bears. */
  readonly loads: readonly IBodyLoad.IWeight[];
  /** The forces that push it or that it leans towards. */
  readonly forces: readonly IBodyLoad.IPush[];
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
    /**
     * The edges that its capture point keeps, with the contacts that are to come.
     *
     * @param height Metres of the mass centre over the highest bearing point.
     */
    reach(height: number): readonly IEdge[];
  }

  /** The mass centre `c` is over the support where `dot(normal, c) <= offset`. */
  export interface IEdge {
    readonly normal: IAutoMovieVector3;
    readonly offset: number;
  }
}

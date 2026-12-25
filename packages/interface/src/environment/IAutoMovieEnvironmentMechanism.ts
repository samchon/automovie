import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";

/**
 * A model with joints that a performance moves, at rest in its place. SDFormat
 * FrameSemantics.cc:1745–1783 resolves the parent frame.
 */
export interface IAutoMovieEnvironmentMechanism {
  /** Environment-relative occurrence, also used by route links. */
  readonly id: string;

  /** Model instance used to look up its joint table. */
  readonly entryId: string;

  /** Its frame in the world at rest, in metres. */
  readonly frame: IAutoMovieRigidTransform;

  /** Joints of the model that open it, in the order of the model. */
  readonly jointIds: readonly string[];

  /**
   * Places between which the whole travels, in authored order, or `null` where only its
   * joints move and it stays.
   */
  readonly stops: readonly IAutoMovieEnvironmentMechanism.IStop[] | null;
}

/** What a fixture has at a stop, independent of the admission clock. */
export namespace IAutoMovieEnvironmentMechanism {
  /** A stop identifies the two states of its opening. */
  export interface IStop {
    /** Stop id scoped to the fixture. */
    readonly id: string;

    /** Boarding portal in the shared graph. */
    readonly portalId: string;

    /** Car threshold to world when stopped, in metres. */
    readonly frame: IAutoMovieRigidTransform;

    /** Id of the landing door instance, null at an ungated station. */
    readonly doorId: string | null;

    /** Whether the car stands here at rest. */
    readonly occupied: boolean;

    /** Whether the opening is clear in the rest state. */
    readonly open: boolean;
  }
}

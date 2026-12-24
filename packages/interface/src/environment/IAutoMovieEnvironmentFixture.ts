import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";

/**
 * Moving assembly at rest. SDFormat FrameSemantics.cc:1745–1783 resolves the parent frame.
 *
 * @todo Waits for the engine to rest and move bodies on any surface or joint.
 *   Then a surface with a load, or a model with joints, replaces this type.
 */
export interface IAutoMovieEnvironmentFixture {
  /** Environment-relative occurrence, also used by route links. */
  readonly id: string;

  /** Mechanism whose motion is timed by the performance. */
  readonly kind: "opening" | "lift" | "ride";

  /** Car or fill model instance used to look up its joint table. */
  readonly entryId: string;

  /** Mechanism to world at rest, in metres. */
  readonly frame: IAutoMovieRigidTransform;

  /** Moving leaves in model joint order. */
  readonly jointIds: readonly string[];

  /** Stops in authored order. A simple opening has none. */
  readonly stops: readonly IAutoMovieEnvironmentFixture.IStop[];
}

/** Lift or ride station geometry, independent of the admission clock. */
export namespace IAutoMovieEnvironmentFixture {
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

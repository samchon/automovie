import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * A reader of every step of one soft-body solve, so a caller that needs the
 * whole trajectory (a performance read by film seconds) solves once instead of
 * replaying from step 0 for each step it reads.
 */
export interface IAutoMovieSoftBodyObserver {
  /**
   * Read one completed step.
   *
   * @param step The absolute step just completed, from 1; step 0 is the rest
   *   before any integration and is not reported.
   * @param positions Every particle's world position, metres, row-major `[x, y,
   *   z, ...]`; lent for the call.
   * @param velocities Every particle's velocity, metres per second, in the same
   *   layout; a held particle reads zero; lent for the call.
   * @param loads The force each held particle bears from the constraints that
   *   tie it to the rest of the body, newtons, world frame, by particle index
   *   and absent for a free particle: the pull a hand holding it feels. Read from the compliant solver's
   *   multipliers (force = lambda times the constraint gradient over the step
   *   squared); empty when the domain declares no compliance, since the
   *   relaxation weights of the plain solver are not forces.
   */
  step(
    step: number,
    positions: Float64Array<ArrayBufferLike>,
    velocities: Float64Array<ArrayBufferLike>,
    loads: readonly (IAutoMovieVector3 | undefined)[],
  ): void;

  /**
   * Read the normal reaction from particle projection onto resolved capsules,
   * once per completed step, after `step`. Each entry sums contacts with one
   * capsule. The linear impulse is measured before particle friction. The
   * caller may use it when placing a capsule for the next step.
   */
  capsuleImpulses?(
    step: number,
    impulses: readonly IAutoMovieSoftBodyObserver.ICapsuleImpulse[],
  ): void;

  /**
   * Read the normal linear and angular reaction on resolved capsules. Each
   * entry sums contact impulses in world axes over the completed step, before
   * particle friction. Called after `step` and `capsuleImpulses` when supplied.
   * Both capsule callbacks read the same records when requested together.
   */
  capsuleSpatialImpulses?(
    step: number,
    impulses: readonly IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse[],
  ): void;
}

/** The capsule impulses a soft-body observer receives. */
export namespace IAutoMovieSoftBodyObserver {
  /** Normal impulse transferred to one resolved capsule in a completed step. */
  export interface ICapsuleImpulse {
    /** Stable identity from the resolved capsule. */
    id: string;

    /** World linear impulse on the capsule, in newton-seconds. */
    impulse: IAutoMovieVector3;
  }

  /** Normal spatial impulse transferred to one capsule in a completed step. */
  export interface ICapsuleSpatialImpulse extends ICapsuleImpulse {
    /** World angular impulse about the resolved segment midpoint, in N m s. */
    angularImpulse: IAutoMovieVector3;
  }
}

import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieProjectileAttitudeFixed } from "./IAutoMovieProjectileAttitudeFixed";
import type { IAutoMovieProjectileAttitudeSpin } from "./IAutoMovieProjectileAttitudeSpin";
import type { IAutoMovieProjectileAttitudeVelocity } from "./IAutoMovieProjectileAttitudeVelocity";
import type { IAutoMovieProjectileFlight } from "./IAutoMovieProjectileFlight";

/**
 * Borrowed finite world launch state: origin in metres, initial velocity in
 * metres/second and constant acceleration in metres/second squared, with an
 * optional quadratic drag and an optional attitude. Projectile readers evaluate
 * the same flight without mutating it.
 *
 * Without `drag` the flight is the closed-form constant-acceleration law; with
 * it, the engine's fixed-step integrator solves
 * `dv/dt = gravity - (rho Cd A / 2m) |vRel| vRel`, where `vRel` is the
 * velocity relative to the air. A state carries rotation when `attitude` is
 * present.
 *
 * @todo Waits for the engine to move any free body under declared forces and
 *   contacts. Then that motion of a free body replaces this type.
 */
export interface IAutoMovieProjectile {
  /** Borrowed finite world launch position in metres. */
  origin: IAutoMovieVector3;

  /** Borrowed finite initial world velocity in metres/second. */
  velocity: IAutoMovieVector3;

  /**
   * Borrowed finite constant world acceleration in metres/second squared; -Y
   * terrestrial gravity is a caller choice.
   */
  gravity: IAutoMovieVector3;

  /**
   * Quadratic air drag on the body; drag-free when absent, and then the closed
   * form is evaluated unchanged.
   */
  drag?: IAutoMovieProjectile.IDrag;

  /** How the body turns in flight; a state carries no rotation when absent. */
  attitude?: IAutoMovieProjectile.IAttitude;

  /**
   * The drag flight's reader, built with the projectile when it has drag; a
   * reader that finds none integrates the flight itself.
   */
  flight?: IAutoMovieProjectileFlight;
}

/** Data and callback contracts shared by the Projectile operations. */
export namespace IAutoMovieProjectile {
  /** Quadratic drag opposite the body's velocity relative to the air. */
  export interface IDrag {
    /**
     * The drag coefficient Cd, dimensionless, finite and non-negative.
     *
     * @minimum 0
     */
    coefficient: number;

    /**
     * The reference area A the coefficient is stated for, m², finite and
     * non-negative.
     *
     * @minimum 0
     */
    area: number;

    /**
     * The body's mass, kg, finite and positive.
     *
     * @exclusiveMinimum 0
     */
    mass: number;

    /** The fluid's density rho, kg/m³; `AutoMovieCoreAir.DENSITY` when absent. */
    density?: number;

    /**
     * The prescribed air velocity at a world point and seconds since launch,
     * metres per second. Omit for still air. The integrator samples this pure
     * field at its numerical stages when drag is positive. Its fixed mesh
     * resolves the field only at those samples. A contact continuation keeps
     * the original field clock across its local launch.
     */
    wind?: (point: IAutoMovieVector3, t: number) => IAutoMovieVector3;
  }

  /**
   * How the body turns in flight:
   *
   * - `velocity`: the body's `+Z` along the flight's velocity, an arrow or a
   *   javelin;
   * - `spin`: turning at a constant rate about an axis of the body from its
   *   launch rotation, a thrown knife or an axe;
   * - `fixed`: its launch rotation kept, a dropped cup.
   */
  export type IAttitude =
    | IAutoMovieProjectileAttitudeVelocity
    | IAutoMovieProjectileAttitudeSpin
    | IAutoMovieProjectileAttitudeFixed;
}

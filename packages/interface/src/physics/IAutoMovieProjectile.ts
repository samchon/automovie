import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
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
 * it, the flight is the solution of `dv/dt = gravity - (rho Cd A / 2m) |v| v`
 * read from the engine's one fixed-step integrator (`AutoMovieEngineAir.prepareProjectile`). Without
 * `attitude` a state carries no rotation, so every reader that existed before
 * attitude reads the same record.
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
  /** Quadratic drag, `F = -1/2 rho Cd A |v| v`. */
  export interface IDrag {
    /** The drag coefficient Cd, dimensionless, finite and non-negative. */
    coefficient: number;

    /**
     * The reference area A the coefficient is stated for, m², finite and
     * non-negative.
     */
    area: number;

    /** The body's mass, kg, finite and positive. */
    mass: number;

    /** The fluid's density rho, kg/m³; `AutoMovieEngineAir.DENSITY` when absent. */
    density?: number;

    /**
     * The air's velocity at a world point and flight second, metres per
     * second; still when absent.
     *
     * @todo Not implemented: the flight does not read it yet.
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

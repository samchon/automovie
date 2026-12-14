import { AutoMovieCoreQuaternion } from "../../../index";
import type {
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileFirstContactContinuousPose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Continuously bounded poses of one rigid actor part for the projectile
 * departure certificate. Each part of a composed actor gets its own pose, so
 * every part stays a separate collider on the same launch clock.
 */
export namespace ProjectileMovingPartFixture {
  /**
   * Declared motion of one rigid part.
   */
  export interface IMotion {
    /** Parent origin at the start second, world metres. Default zero. */
    origin?: IAutoMovieVector3;
    /** Constant world velocity of the parent origin, metres per second. Default zero. */
    velocity?: IAutoMovieVector3;
    /** Unit world axis of the constant spin. Default world up. */
    axis?: IAutoMovieVector3;
    /** Signed spin about the axis, radians per second. Default zero. */
    angularVelocity?: number;
    /** Declared angular-speed bound, radians per second; at least the spin. Default the spin's magnitude. */
    angularBound?: number;
    /** Launch-relative second at which the part is at its origin. Default zero. */
    start?: number;
  }

  /**
   * Build the continuous pose of one rigid part from its declared motion.
   */
  export function part(
    motion: IMotion = {},
  ): IAutoMovieProjectileFirstContactContinuousPose {
    const origin: IAutoMovieVector3 = { ...(motion.origin ?? ZERO) };
    const velocity: IAutoMovieVector3 = { ...(motion.velocity ?? ZERO) };
    const axis: IAutoMovieVector3 = motion.axis ?? UP;
    const spin: number = motion.angularVelocity ?? 0;
    const bound: number = motion.angularBound ?? Math.abs(spin);
    const start: number = motion.start ?? 0;
    if (!(bound >= Math.abs(spin)))
      throw new RangeError("The angular bound must cover the actual spin.");
    const spinDegrees: number = (spin * 180) / Math.PI;
    const turn: (degrees: number) => IAutoMovieQuaternion =
      spin === 0
        ? AutoMovieCoreQuaternion.identity
        : AutoMovieCoreQuaternion.prepareAxisAngle(axis);
    return {
      at: (seconds: number): IAutoMovieRigidTransform => {
        const elapsed: number = seconds - start;
        return {
          position: {
            x: origin.x + velocity.x * elapsed,
            y: origin.y + velocity.y * elapsed,
            z: origin.z + velocity.z * elapsed,
          },
          rotation: turn(spinDegrees * elapsed),
        };
      },
      bound: (
        _start: number,
        end: number,
      ): IAutoMovieProjectileFirstContact.IMotionBound => ({
        end,
        referenceVelocity: { ...velocity },
        velocityError: 0,
        angularSpeed: bound,
      }),
    };
  }

  /**
   * Vertical translation used by the tangent-sphere oracle of #3929.
   */
  export function rising(
    speed: number,
    start: number = 0,
  ): IAutoMovieProjectileFirstContactContinuousPose {
    return part({ velocity: { x: 0, y: speed, z: 0 }, start });
  }
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

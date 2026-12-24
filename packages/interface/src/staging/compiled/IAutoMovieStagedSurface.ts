import type { IAutoMovieWaterSurfaceGerstner } from "../../fluid/IAutoMovieWaterSurfaceGerstner";
import type { IAutoMovieWaterSurfaceSea } from "../../fluid/IAutoMovieWaterSurfaceSea";
import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";

/**
 * Waves that run over the surface of a declared fluid, as they are drawn.
 *
 * The same waves bear what floats, so a picture that reads them here shows the water that
 * moves the bodies. Their height at a second follows from that second alone.
 */
export interface IAutoMovieStagedSurface {
  /** The influence with its pass. */
  readonly statement: IAutoMovieStagingAddress;

  /** Seconds in which they run. */
  readonly interval: IAutoMovieMotionInterval;

  /** Number of the body that carries the fluid. */
  readonly body: number;

  /** Number of its link. */
  readonly link: number;

  /** The frame of the surface in that link. The waves run along its X and Z and rise along its Y. */
  readonly place: IAutoMovieRigidTransform;

  /** The waves, with their level above the XZ plane of `place`. */
  readonly waves: IAutoMovieWaterSurfaceGerstner | IAutoMovieWaterSurfaceSea;

  /** Metres per second squared, which the waves run by. */
  readonly gravity: number;
}

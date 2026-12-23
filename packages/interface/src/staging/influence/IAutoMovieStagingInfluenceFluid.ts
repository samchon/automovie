import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieBodySet } from "../term/IAutoMovieBodySet";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";

/**
 * A fluid that surrounds bodies: it bears them by the volume below its surface
 * and resists and lifts every moving surface.
 */
export interface IAutoMovieStagingInfluenceFluid {
  /** The variant. */
  readonly type: "fluid";

  /** What it acts on. */
  readonly on: IAutoMovieBodySet;

  /**
   * The frame that carries the fluid. Its XZ plane is the surface, below which
   * the fluid lies.
   */
  readonly surface: IAutoMovieFrameReference;

  /** Whether the fluid ends at that surface or fills all space. */
  readonly bounded: boolean;

  /**
   * Kilograms per cubic metre.
   *
   * @exclusiveMinimum 0
   */
  readonly density: number;

  /**
   * Viscosity, pascal seconds.
   *
   * @minimum 0
   */
  readonly viscosity: number;

  /** Its flow in the axes of `surface`, metres per second. */
  readonly flow: IAutoMovieVector3;

  /** Size of the flow over time. Absent, 1. */
  readonly size?: IAutoMovieStagingScalar;
}

import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
  IAutoMovieWaterSurfaceGerstner,
  IAutoMovieWaterSurfaceSea,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "../motion/IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";

/**
 * A deep-water surface whose height, slope and flow are read at any point and
 * second.
 *
 * Use it for a sea under boats, swimmers and splashes. Give `ground` to a
 * `hull` vehicle's `surface`. For a pool or a shallow channel that is stirred
 * use `AutoMovieEngineFluid`. Skill changes nothing here.
 */
export namespace AutoMovieEngineWaterSurface {
  /** The surface at a plan point and second. */
  export interface ISample {
    /** World metres along +Y. */
    height: number;

    /** The unit normal, upward. */
    normal: IAutoMovieVector3;

    /** The water's velocity there, metres per second. */
    velocity: IAutoMovieVector3;
  }

  /** A surface prepared once. */
  export interface IPrepared {
    /** The surface over a world plan point at a film second. */
    at: (x: number, z: number, seconds: number) => ISample;

    /** The place a water particle at rest at a point is moved to. */
    particle: (x: number, z: number, seconds: number) => IAutoMovieVector3;

    /** The surface at a film second as ground a hull floats on. */
    ground: (seconds: number) => IAutoMovieMotionGround;

    /** The highest crest over rest, metres. */
    crest: number;
  }

  /** Why a surface is refused. */
  export type RefusalKind = "waves" | "steepness" | "spectrum";

  /**
   * Prepares a surface from waves stated one by one, or from the wind that
   * raised them.
   *
   * A wind sea draws its waves by `seed`, and equal seeds give equal seas.
   * Stated waves read no seed.
   *
   * Follows Tessendorf 2004, "Simulating Ocean Water", its Gerstner waves and
   * Phillips spectrum, over `AutoMovieEngineSpectralField`.
   *
   * @param sea The waves, or the wind sea.
   * @returns The surface, or a refusal: `waves` (axis `waves`) for none: give
   *   one; `steepness` (axis `waves[i].steepness` or `choppiness`) that folds
   *   the surface: use one in `feasible`; `spectrum` (axis `wind`, `shortest`
   *   or `count`) out of range: use one in `feasible`.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    sea: IAutoMovieWaterSurfaceGerstner | IAutoMovieWaterSurfaceSea,
  ): IAutoMovieEnginePrepared<IPrepared> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineWaterSurface.prepare", [sea]);
  }
}

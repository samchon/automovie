import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
  IAutoMovieWaterSurfaceGerstner,
  IAutoMovieWaterSurfaceSea,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "../motion/IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";

/** A deep-water surface hulls, swimmers and splashes read. */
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
   * Prepares a deep-water surface (Tessendorf 2004, "Simulating Ocean Water",
   * Gerstner waves and the Phillips spectrum, over
   * `AutoMovieEngineSpectralField`).
   *
   * @param sea The waves stated one by one, or a wind sea drawn by seed.
   * @returns The surface, or a refusal: `waves` for none; `steepness` that
   *   folds the surface; `spectrum` figures out of range.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    sea: IAutoMovieWaterSurfaceGerstner | IAutoMovieWaterSurfaceSea,
  ): IAutoMovieEnginePrepared<IPrepared> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineWaterSurface.prepare", [sea]);
  }
}

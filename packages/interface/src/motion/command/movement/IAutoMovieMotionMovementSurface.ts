import type { IAutoMovieWaterSurfaceGerstner } from "../../../fluid/IAutoMovieWaterSurfaceGerstner";
import type { IAutoMovieWaterSurfaceSea } from "../../../fluid/IAutoMovieWaterSurfaceSea";
import type { IAutoMovieMotionImprint } from "./IAutoMovieMotionImprint";
import type { IAutoMovieMotionWake } from "./IAutoMovieMotionWake";

/** Ground or water displaced from its rest level. */
export interface IAutoMovieMotionMovementSurface {
  /** The displaced surface. */
  readonly type: "surface";

  /** What displaces it: waves, a moving hull, or feet and wheels. */
  readonly displacement:
    | IAutoMovieMotionImprint
    | IAutoMovieMotionWake
    | IAutoMovieWaterSurfaceGerstner
    | IAutoMovieWaterSurfaceSea;
}

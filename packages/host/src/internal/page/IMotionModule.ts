import type { IAutoMovieDeclaration, IAutoMovieProductionFrameRate } from "@automovie/interface";

/** One entry's complete source and requested playback schedules. */
export interface IMotionModule {
  readonly declarations: readonly IAutoMovieDeclaration[];
  readonly performance: string;
  readonly rates: readonly IAutoMovieProductionFrameRate[];
}

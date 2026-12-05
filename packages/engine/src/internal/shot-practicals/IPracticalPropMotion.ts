import type { IAutoMovieTransform } from "@automovie/interface";

/** The motion of one staged prop shared by its bound emitters. */
export interface IPracticalPropMotion {
  /** Whether any clip animates the prop. */
  readonly moving: boolean;

  /** Binds the prop world sampler on first call and returns it after. */
  readonly prepareWorld: () => (time: number) => IAutoMovieTransform;
}

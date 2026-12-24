import type { IAutoMovieResolveHumanoidRingModules } from "@automovie/interface";

/** Neutral sections of the bind, with +X to the left and +Z ahead, retaining the bone of each module. */
export interface IHumanRings {
  readonly modules: readonly IAutoMovieResolveHumanoidRingModules.IModule[];

  /**
   * Permitted surface compression in metres.
   *
   * @minimum 0
   */
  readonly give: number;
}

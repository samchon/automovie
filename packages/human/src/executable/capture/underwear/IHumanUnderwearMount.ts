import type { IAutoMovieGarmentStretchFit } from "@automovie/interface";

/** Two opaque layers mounted on one private, posed wearer. */
export interface IHumanUnderwearMount {
  /**
   * Refit in model space and reveal both layers as they lie.
   *
   * @returns What the refit covers. Its faults are drawn and go to standard error.
   * @throws Error when a layer could not be placed on this pose, or a binding has changed.
   */
  update(): IAutoMovieGarmentStretchFit.IReport;

  /** Detach and release the layers before disposing the wearer. */
  dispose(): void;
}

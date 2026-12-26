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

  /** Recheck the measured body and its attached surfaces without refitting. */
  readonly checkWearer?: () => void;

  /** Detach and release the layers before disposing the wearer. */
  dispose(): void;
}

import type { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type { IAutoMovieModel } from "@automovie/interface";

/** The wearer of a dressing as it is drawn and moves. */
export interface IDressingWearer {
  /** Its model, with a rig. */
  readonly model: IAutoMovieModel;

  /** Hangs what lies on the dressed surface on the skin of the model, at rest. */
  readonly hang: ReturnType<typeof AutoMovieGeometrySkinning.prepareHanging>;
}

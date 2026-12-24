import type { IAutoMovieClipMap } from "../../staging/clip/IAutoMovieClipMap";

/** How a take is fitted to the rig of its own model. */
export interface IAutoMovieExternalMotionNativeHandoff {
  /** Mode discriminator. */
  mode: "native";

  /**
   * One pair for each node, and a slide for each moved node below a topmost one, with
   * the size and the seconds of the file. The model stands where the file puts its first
   * topmost node. Weights have no entry, because the file does not name the channels of
   * a rig, so the author adds them.
   */
  map: IAutoMovieClipMap;
}

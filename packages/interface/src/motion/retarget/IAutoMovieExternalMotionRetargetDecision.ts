import type { IAutoMovieClipMap } from "../../staging/clip/IAutoMovieClipMap";

/** A take moves another rig of any body, by the map that the author confirms. */
export interface IAutoMovieExternalMotionRetargetDecision {
  /** Mode discriminator. */
  mode: "retarget";

  /** Inspected take id such as `clip_0`. */
  take: string;

  /** Which node of the file stands for which link of the rig. No name is matched. */
  map: IAutoMovieClipMap;

  /** Identity of the rig or of its body, resolved after ingest. */
  target: string;
}

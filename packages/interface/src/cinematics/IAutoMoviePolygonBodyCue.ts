import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMoviePolygonBodyCueBend } from "./IAutoMoviePolygonBodyCueBend";
import type { IAutoMoviePolygonBodyCueDetach } from "./IAutoMoviePolygonBodyCueDetach";

/**
 * An authored shot cue for the visible polygon body. The cue moves the selected
 * rigid part and its descendants at source time. A bend follows the living
 * pose's joint. A detached part leaves from the cue's sampled pose and then
 * follows the authored shot-world displacement.
 *
 * @todo Waits for the engine to turn any joint of any model and to end its
 *   attachment at a declared instant. Then a track of that joint, and the path
 *   of the released part, replace this type.
 */
export type IAutoMoviePolygonBodyCue =
  | IAutoMoviePolygonBodyCueBend
  | IAutoMoviePolygonBodyCueDetach;

/** The cue variants, selected by `kind`, and the fields they share. */
export namespace IAutoMoviePolygonBodyCue {
  /** The subject, branch and timing every cue carries. */
  export interface IBase {
    /** Id of the staged actor whose polygon drawing receives the cue. */
    readonly subject: string;

    /**
     * Root of a branch with a visible polygon part. The body drawing has no eye
     * or jaw branches.
     */
    readonly bone: Exclude<
      AutoMovieHumanoidBone,
      "leftEye" | "rightEye" | "jaw"
    >;

    /** Cue start in shot-local seconds. */
    readonly at: number;

    /**
     * Transition length in seconds. Zero selects the final transform at the
     * cue.
     */
    readonly duration: number;
  }
}

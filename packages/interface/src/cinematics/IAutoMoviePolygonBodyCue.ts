import type { IAutoMovieQuaternion } from "../geometry/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/**
 * An authored shot cue for the visible polygon body. The cue moves the selected
 * rigid part and its descendants at source time. A bend follows the living
 * pose's joint. A detached part leaves from the cue's sampled pose and then
 * follows the authored shot-world displacement.
 */
export type IAutoMoviePolygonBodyCue =
  | IAutoMoviePolygonBodyCue.IBend
  | IAutoMoviePolygonBodyCue.IDetach;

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

  /** A bend of the visible branch about the current bone's origin. */
  export interface IBend extends IBase {
    /** Bend the visible branch about the current bone's origin. */
    readonly kind: "bend";

    /** Final unit-quaternion turn in the current bone's local frame. */
    readonly rotation: IAutoMovieQuaternion;
  }

  /** A release of the displayed branch from the pose at the cue. */
  export interface IDetach extends IBase {
    /** Release the displayed branch from the pose at the cue. */
    readonly kind: "detach";

    /** Final unit-quaternion turn in shot-world axes about the release origin. */
    readonly rotation: IAutoMovieQuaternion;

    /** Final displacement of the release origin in shot-world metres. */
    readonly translation: IAutoMovieVector3;
  }
}

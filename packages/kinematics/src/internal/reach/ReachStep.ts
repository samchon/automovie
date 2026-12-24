import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One free movement between two frames, in the world while everything free is at rest. Its
 * bounds count from there, in the sense in which the frame behind it moves.
 */
export type ReachStep =
  | {
      readonly type: "slide";
      /** Unit direction. */
      readonly direction: IAutoMovieVector3;
      /** Least and greatest way, metres. */
      readonly least: number;
      readonly most: number;
    }
  | {
      /** A turn about one axis. */
      readonly type: "hinge";
      readonly centre: IAutoMovieVector3;
      /** Unit direction. */
      readonly axis: IAutoMovieVector3;
      /** Least and greatest angle, radians. */
      readonly least: number;
      readonly most: number;
    }
  | {
      /** A turn about any axis that is square to the one of the twist. */
      readonly type: "swing";
      readonly centre: IAutoMovieVector3;
      /** Greatest angle, radians. */
      readonly most: number;
    };

import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHangingStretch } from "../internal/model-lines/IHangingStretch";

/** How a line lies, before anything of it is drawn. */
export interface IAutoMovieGeometryLineCourse {
  /** Length of the tight line, metres. */
  readonly tight: number;

  /** Contacts and free stretches from the first hold to the last. What has no length is left out. */
  readonly pieces: readonly (
    | IAutoMovieGeometryLineCourse.IContact
    | IAutoMovieGeometryLineCourse.IStretch
  )[];
}
export namespace IAutoMovieGeometryLineCourse {
  /**
   * The line on one round body, without a corner.
   *
   * What the slack adds to a tight contact belongs to it where both run in one direction. Where
   * an angle within the tolerance is left between them, two contacts on the same body follow
   * each other.
   */
  export interface IContact {
    readonly type: "contact";
    readonly from: IAutoMovieVector3;
    readonly to: IAutoMovieVector3;

    /** Length on the body, metres. */
    readonly length: number;

    /** Angle about the body, radians. */
    readonly turn: number;

    /** Distance from the centre or axis to the centreline, metres. */
    readonly radius: number;

    /** Point at a share of the length. */
    readonly at: (share: number) => IAutoMovieVector3;

    /** Unit direction at a share of the length. */
    readonly tangent: (share: number) => IAutoMovieVector3;
  }

  /** The line between two places where nothing touches it. */
  export interface IStretch {
    readonly type: "stretch";
    readonly from: IAutoMovieVector3;
    readonly to: IAutoMovieVector3;

    /** Length of the line, metres. That of a tight stretch is exactly the distance of its ends. */
    readonly length: number;

    /**
     * Why it does not hang as declared, or `null` where it does.
     *
     * With `null` each place where it leaves a body lies within a sixteenth of `within` of an
     * exact one, measured along the body, also where it hangs between two bodies. There the
     * hanging curve touches the body in the direction of the returned arc. Slack only lengthens
     * the arcs of the tight line, which bend on a body by no more than another sixteenth.
     *
     * - `order`: its length does not reach over all the bodies that it meets in their order, so
     *   it hangs as if there were none.
     * - `contact`: one of these two bounds is not shown. The places can still be right.
     */
    readonly unmet: IHangingStretch.Unmet | null;
  }
}

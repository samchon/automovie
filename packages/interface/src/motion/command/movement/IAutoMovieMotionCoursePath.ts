import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieMotionProfileJerkLimited } from "../../profile/IAutoMovieMotionProfileJerkLimited";
import type { IAutoMovieMotionSpatialPath } from "./IAutoMovieMotionSpatialPath";

/** A trip of a root along a world path. */
export interface IAutoMovieMotionCoursePath {
  /** The trip along a path. */
  readonly type: "path";

  /** The track, road or cable. */
  readonly path: IAutoMovieMotionSpatialPath;

  /**
   * The leading point's arc distance in metres over the film: one rest-to-rest
   * run within its travel limits, or the marks it passes.
   */
  readonly run:
    | Omit<IAutoMovieMotionProfileJerkLimited, "type">
    | readonly IAutoMovieMotionCoursePath.IMark[];

  /**
   * Metres behind the leading point of a second point on the path. The root's
   * +Z then joins the two. Absent to keep the path's tangent.
   */
  readonly span?: number;

  /** The entity's root in the leading frame; its origin when absent. */
  readonly mount?: IAutoMovieRigidTransform;
}

/** Marks of {@link IAutoMovieMotionCoursePath}. */
export namespace IAutoMovieMotionCoursePath {
  /**
   * A distance passed at a film second. The speed is even from one mark to the
   * next, and two marks at one distance dwell there.
   */
  export interface IMark {
    /** The film second. */
    readonly time: number;

    /** The leading point's arc distance, metres. */
    readonly distance: number;
  }
}

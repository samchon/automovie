import type { IAutoMovieInspectionPickHit } from "./IAutoMovieInspectionPickHit";
import type { IAutoMovieInspectionPickPoint } from "./IAutoMovieInspectionPickPoint";

/**
 * What lies under one point of a drawn frame: every drawn surface the camera
 * ray through it crosses between the near and far planes, nearest first.
 *
 * The answer describes the posed surfaces of the delivered scene at the frame's
 * time and camera, transparent surfaces included, so a writer finds which node,
 * copy, bone, material or other part causes a penetration or an occlusion.
 */
export interface IAutoMovieInspectionPick {
  /** The point asked. */
  point: IAutoMovieInspectionPickPoint;

  /**
   * The surfaces crossed in order of depth, ties by path and then triangle;
   * empty when the ray meets nothing drawn.
   */
  hits: IAutoMovieInspectionPickHit[];

  /**
   * Paths of drawn meshes the query cannot reproduce on the CPU, such as
   * instanced or batched meshes and materials that displace vertices on the
   * GPU, whose surfaces may also lie under the point.
   */
  skipped: string[];

  /** What an object's owner failed to tell of a hit; absent when none did. */
  failures?: IAutoMovieInspectionPick.IFailure[];
}

/** Named shapes of `IAutoMovieInspectionPick`. */
export namespace IAutoMovieInspectionPick {
  /** One describer that did not answer for one hit. */
  export interface IFailure {
    /** The describer's id. */
    describer: string;

    /** Inspection path of the object hit. */
    path: string;

    /** Why it did not answer. */
    message: string;
  }
}

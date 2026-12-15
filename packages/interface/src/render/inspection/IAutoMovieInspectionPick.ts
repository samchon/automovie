import type { IAutoMovieInspectionPickHit } from "./IAutoMovieInspectionPickHit";
import type { IAutoMovieInspectionPickPoint } from "./IAutoMovieInspectionPickPoint";

/**
 * What lies under one point of a drawn frame: every drawn surface the camera
 * ray through it crosses between the near and far planes, nearest first.
 *
 * The answer describes the posed surfaces of the delivered scene at the frame's
 * time and camera, transparent surfaces included, so a writer finds which node,
 * bone or material causes a penetration or an occlusion.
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
}

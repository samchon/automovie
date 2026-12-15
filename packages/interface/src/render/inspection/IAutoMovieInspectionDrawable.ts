import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * The world-space bounds of drawn geometry and marks at one identity path.
 *
 * A path can collect an object's geometry and its marks. Consumers borrow the
 * record and corner objects without mutation or an ownership transfer; sharing
 * those corners remains permitted. expandInspectionSweep refuses unordered
 * bounds.
 */
export interface IAutoMovieInspectionDrawable {
  /** Identity path of the object, names joined by `/`. */
  path: string;

  /**
   * Stable identity paths of the objects drawn at `path`: the path read with
   * the model and part ids that display names replaced, which a pattern also
   * matches. Absent when every such object's identity path is `path` itself.
   */
  identities?: string[];

  /** Corner of the world-space box with the smallest coordinates, in metres. */
  min: IAutoMovieVector3;

  /** Corner of the world-space box with the largest coordinates, in metres. */
  max: IAutoMovieVector3;
}

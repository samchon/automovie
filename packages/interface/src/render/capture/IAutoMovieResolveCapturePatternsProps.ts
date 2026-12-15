import type { IAutoMovieInspectionRequest } from "../inspection/IAutoMovieInspectionRequest";

/**
 * Inspection patterns and current scene paths for a capture-resolution receipt.
 * resolveCapturePatterns applies the same path grammar as drawing, reporting
 * topmost matched paths and counts without retaining scene objects.
 */
export interface IAutoMovieResolveCapturePatternsProps {
  /** Object and mark paths of the drawn scene, in its order. */
  paths: readonly string[];

  /**
   * The stable identity path of the first object at each object path, where a
   * display name replaced a model or part id, which a pattern also matches. A
   * mark path takes the identity of the object path it extends. Absent when no
   * display name hides an id.
   */
  aliases?: ReadonlyMap<string, string>;

  /** The cell's inspection request. */
  request: IAutoMovieInspectionRequest;

  /** The cell's view text. */
  view: string;
}

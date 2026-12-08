import type { IAutoMovieDrawingFeature } from "./IAutoMovieDrawingFeature";

/**
 * A note pinned to one feature of the design, authored on a view.
 *
 * Every derivation re-resolves `target` and copies `id` and `text` verbatim.
 * `AutoMovieEngineDrawing.deriveAutoMovieDrawing` refuses a view in which two
 * notes share an id.
 */
export interface IAutoMovieDrawingAnnotationSpec {
  /** Annotation id, unique among the view's notes. */
  id: string;

  /** Note text, drawn as authored. */
  text: string;

  /** Feature the note is pinned to. */
  target: IAutoMovieDrawingFeature;
}

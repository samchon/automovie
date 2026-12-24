import type { IAutoMovieInspectionFocus } from "./IAutoMovieInspectionFocus";

/**
 * A view by name, with the switches a fitted view takes; its text is the name
 * followed by `@ortho`, `@follow`, `@focus=<pattern>` or `@flagged`.
 */
export interface IAutoMovieInspectionViewNamed {
  /** Discriminant. */
  type: "named";

  /**
   * The view's name, such as `front`, `three-quarter` or a subject's own
   * view.
   */
  name: string;

  /**
   * Where the name is looked up: `scene` among the subject's own views and
   * `viewpoint` among the built-in viewpoints. Omit it to take the subject's
   * view first and the viewpoint when the subject has none of that name.
   */
  from?: "scene" | "viewpoint";

  /**
   * Whether the fitted camera is orthographic, which draws lengths true to
   * scale across the picture.
   */
  orthographic: boolean;

  /**
   * Whether the view is fitted at each drawn second alone instead of over
   * every second a capture plans, so a travelling subject stays large in the
   * picture at the cost of one shared camera across times.
   */
  follow: boolean;

  /**
   * What the fitted camera frames instead of everything drawn, or null for
   * everything drawn.
   */
  focus: IAutoMovieInspectionFocus | null;
}

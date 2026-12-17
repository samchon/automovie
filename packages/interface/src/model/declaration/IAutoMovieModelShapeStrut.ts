import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A straight round bar between two anchors, such as a leg, rail, spoke or shaft.
 *
 * The anchors give its length and place, so no connection places it. Its local
 * Y runs from `from` to `to` with the origin midway.
 */
export interface IAutoMovieModelShapeStrut {
  /** Discriminator. */
  type: "strut";

  /**
   * Radius in metres. State this or `section`.
   *
   * @exclusiveMinimum 0
   */
  radius?: number;

  /**
   * A rectangular bar in place of a round one, with flat ends. Its X and Z are
   * what the least turn from `+Y` leaves of the model's own.
   */
  section?: IAutoMovieModelShapeStrut.ISection;

  /** Centre of the first end; its orientation is ignored. */
  from: IAutoMovieModelAnchor;

  /** Centre of the second end; its orientation is ignored. */
  to: IAutoMovieModelAnchor;

  /** Adds hemispherical ends beyond the two anchors; flat when absent. */
  round?: boolean;
}
export namespace IAutoMovieModelShapeStrut {
  /** A bar's rectangular section, metres. */
  export interface ISection {
    /**
     * Size along local X.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * Size along local Z.
     *
     * @exclusiveMinimum 0
     */
    depth: number;
  }
}

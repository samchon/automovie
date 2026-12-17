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
   * Radius in metres, positive, or the weight that gives it. State this or
   * `section`.
   */
  radius?: number | IAutoMovieModelShapeStrut.IWeight;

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

  /**
   * Draws back one flat end along the bar until its rim, and not its centre,
   * meets the level of its anchor, as a leaning leg meets the floor. Takes a
   * round bar of a stated `radius`.
   */
  rim?: "from" | "to";
}
export namespace IAutoMovieModelShapeStrut {
  /**
   * What a solid bar with flat ends weighs, where its thickness was not
   * measured: its radius is the one whose cylinder has this mass.
   */
  export interface IWeight {
    /**
     * Mass of the bar, kilograms.
     *
     * @exclusiveMinimum 0
     */
    mass: number;

    /**
     * Density of its material, kilograms per cubic metre.
     *
     * @exclusiveMinimum 0
     */
    density: number;
  }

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

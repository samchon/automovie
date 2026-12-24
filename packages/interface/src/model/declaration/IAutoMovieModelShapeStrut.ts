import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelConnection } from "./IAutoMovieModelConnection";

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
   * A rectangular bar in place of a round one, with flat ends. How it lies about
   * its own length is stated by `across`.
   */
  section?: IAutoMovieModelShapeStrut.ISection;

  /** Centre of the first end; its orientation is ignored. */
  from: IAutoMovieModelAnchor;

  /** Centre of the second end; its orientation is ignored. */
  to: IAutoMovieModelAnchor;

  /**
   * Length in radii of the bar, in place of the distance to `to`, which then
   * gives only its direction: the head of a dumbbell is as thick as 0.8 of its
   * radius.
   */
  length?: IAutoMovieModelShapeStrut.ILength;

  /**
   * Leaves the bar out of the model where its anchors meet, as the shaft
   * between a barbell's hand and collar when the grip reaches the collar. A
   * group of its mass goes on without it. Any other part, site, line or
   * connection that names it is left out then, with a finding. Takes a `radius` in metres or a
   * `section`, without `length`, `rim`, `scale` or `clear`.
   */
  vanish?: true;

  /** Adds hemispherical ends beyond the two anchors; flat when absent. */
  round?: boolean;

  /**
   * Draws back one flat end along the bar until its rim, and not its centre,
   * meets the level of its anchor, as a leaning leg meets the floor. Takes a
   * round bar of a stated `radius`.
   */
  rim?: "from" | "to";

  /** Stretches a chain of bars that hangs from this one to the floor. */
  scale?: IAutoMovieModelShapeStrut.IScale;

  /**
   * Moves the bar, once its anchors have laid it, along a direction until it
   * keeps a gap from other parts.
   */
  clear?: IAutoMovieModelConnection.IClear;
}
export namespace IAutoMovieModelShapeStrut {
  /**
   * What a solid weighs, where its thickness was not measured. The radius of a
   * bar with flat ends is the one whose cylinder has this mass.
   */
  export interface IWeight {
    /**
     * Its mass, kilograms. Absent, the solids that state none share evenly what
     * the parts of `after` leave of the model's stated `mass`.
     *
     * @exclusiveMinimum 0
     */
    mass?: number;

    /**
     * Parts weighed before a solid without a `mass`, each by its own `mass`, else
     * by its volume and relative density.
     *
     * @uniqueItems
     */
    after?: readonly string[];

    /**
     * Density of its material, kilograms per cubic metre.
     *
     * @exclusiveMinimum 0
     */
    density: number;

    /**
     * Least radius, metres, for a bar whose mass asks for less; none when absent.
     *
     * @exclusiveMinimum 0
     */
    minimum?: number;
  }

  /**
   * One factor for the lengths of a chain, as a source rig's limb is fitted to a
   * body whose hip stands at a stated height. Thicknesses stay as stated.
   */
  export interface IScale {
    /**
     * The bars of the chain from this one down, each hanging from the one before
     * it.
     *
     * @minItems 1
     * @uniqueItems
     */
    chain: readonly string[];

    /** The lowest point of the last bar lies on the floor. */
    floor: true;
  }

  /** A bar's length by its own thickness. */
  export interface ILength {
    /**
     * Length over radius.
     *
     * @exclusiveMinimum 0
     */
    radii: number;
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

    /**
     * Where local X points, in the model's axes, made square to the bar and never
     * along it. Absent, X and Z are what the least turn from `+Y` leaves of the
     * model's own. Near straight down that turn changes much with a small lean, so
     * state it for a bar that runs downward.
     */
    across?: IAutoMovieVector3;
  }
}

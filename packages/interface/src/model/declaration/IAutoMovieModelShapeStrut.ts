import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelConnection } from "./IAutoMovieModelConnection";
import type { IAutoMovieModelShapeTube } from "./IAutoMovieModelShapeTube";
import type { IAutoMovieModelSurfaceEnds } from "./IAutoMovieModelSurfaceEnds";

/**
 * A straight bar between two anchors, such as a leg, rail, spoke or shaft.
 *
 * The anchors give its length and place, so no connection places it. Its local
 * Y runs from `from` to `to` with the origin midway.
 */
export interface IAutoMovieModelShapeStrut {
  /** Discriminator. */
  type: "strut";

  /**
   * Radius in metres, positive, or the weight that gives it. State one of
   * `radius`, `section` and `wall`.
   */
  radius?: number | IAutoMovieModelShapeStrut.IWeight;

  /**
   * A rectangular bar in place of a round one, with flat ends. How it lies about
   * its own length is stated by `across`.
   */
  section?: IAutoMovieModelShapeStrut.ISection;

  /**
   * Flat-ended round span with radii varying linearly between its ends.
   * Omit `length`, `rim`, `round`, `vanish` and `clear` with this profile.
   */
  wall?: IAutoMovieModelShapeStrut.IWall;

  /** Centre of the first end before any trim or overlap. Its orientation is ignored. */
  from: IAutoMovieModelAnchor;

  /** Centre of the second end; its orientation is ignored. */
  to: IAutoMovieModelAnchor;

  /** End on named surfaces. Omit for the two stated anchors. */
  readonly surfaceEnds?: IAutoMovieModelSurfaceEnds;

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
   * `section`, without `length`, `rim` or `clear`.
   */
  vanish?: true;

  /** Adds hemispherical ends beyond the two anchors; flat when absent. */
  round?: boolean;

  /**
   * Draw the named flat end or both ends back along the bar until the
   * extreme edge meets its anchor's Y level. Requires a stated radius
   * or rectangular section, a difference in height and positive length
   * after trimming. Absent, neither end is trimmed.
   */
  rim?: "from" | "to" | "both";

  /**
   * Moves the bar, once its anchors have laid it, along a direction until it
   * keeps a gap from other parts.
   */
  clear?: IAutoMovieModelConnection.IClear;
}
export namespace IAutoMovieModelShapeStrut {
  /** Radii at the two flat ends, including any extension of the first end. */
  export interface IWall {
    /** First end, metres. The outer radius is positive and exceeds the inner radius. */
    from: Pick<IAutoMovieModelShapeTube.IStation, "outer" | "inner">;

    /** Last end, metres. The outer radius is positive and exceeds the inner radius. */
    to: Pick<IAutoMovieModelShapeTube.IStation, "outer" | "inner">;

    /**
     * Extend the first end backwards along the axis until the whole rim
     * reaches or passes the plane through the first anchor, then by
     * `depth` more. Absent, the end is centred on the anchor.
     */
    overlap?: {
      /** Plane normal in the anchors' enclosing frame, with a nonzero axial component. */
      normal: IAutoMovieVector3;

      /**
       * Additional axial distance in metres.
       *
       * @minimum 0
       */
      depth: number;
    };
  }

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

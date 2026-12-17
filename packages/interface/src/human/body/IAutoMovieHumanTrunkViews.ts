import type { IAutoMovieViewSection } from "../../construction/chart/IAutoMovieViewSection";
import type { IAutoMovieHumanTrunkConnection } from "../construction/IAutoMovieHumanTrunkConnection";
import type { IAutoMovieHumanSectionSiteGirth } from "../lofting/IAutoMovieHumanSectionSiteGirth";
import type { IAutoMovieHumanSectionSiteShoulder } from "../lofting/IAutoMovieHumanSectionSiteShoulder";

/**
 * The trunk as its views draw it: the input of the trunk's view part
 * (`AutoMovieHumanTrunkViewPart`). It is in calibration millimetres in the body
 * frame: forward +X, up +Y, left +Z.
 *
 * Every value is a knot at a named site at that site's height. The front view
 * gives the left half breadth, and the right side is its reflection. The side
 * view gives the front and back profiles as forward places. Each site's values
 * are the person's published measures where they exist and sourced laws
 * elsewhere. The measures are `chestBreadth` at the chest, `waistBreadth` and
 * `waistDepth` at the natural waist, and `hipBreadth` and `buttockDepth` at the
 * hip. Their heights follow ANSUR II and ISO 8559-1. The caller chooses which
 * applies, and this type holds only the result.
 *
 * The trunk is drawn without its protrusions, so no measure is counted twice.
 * At the chest the front profile is the chest wall's, since the breasts are
 * parts of their own. At the buttock the back profile is the base's, since the
 * gluteal masses are parts of their own.
 */
export interface IAutoMovieHumanTrunkViews {
  /**
   * Actual canonical neck family/frame; both original builders consume this
   * same regular boundary.
   */
  connection?: IAutoMovieHumanTrunkConnection.IDefinition;
  /**
   * The perineum: the trunk's bottom pole, where every outline meets at one
   * point. Its height is the crotch's (ISO 8559-1 5.7.6, the inseam over the
   * lateral malleolus), its forward place on the median line.
   */
  perineum: IAutoMovieHumanTrunkViews.IPerineum;

  /**
   * The sites, by strictly rising height above the perineum, each a knot of
   * every outline. The last is the trunk's open top inside the neck, which the
   * neck's merge covers.
   */
  sites: IAutoMovieHumanTrunkViews.ISite[];

  /**
   * Retained back observations between named sites, calibration mm.
   * TrunkViews.of omits rows at named heights; direct callers must supply
   * noncolliding heights or the scalar owner refuses. Absent for independently
   * authored standalone views.
   */
  backProfile?: IAutoMovieHumanTrunkViews.IBackProfileItem[];
}

/**
 * Type contracts exchanged by IAutoMovieHumanTrunkViews; runtime evaluation
 * remains in Human.
 */
export namespace IAutoMovieHumanTrunkViews {
  /** One site's knots. */
  export interface ISite {
    /**
     * The measurement site, such as `chest` or `waist`, named in diagnostics
     * and identity checks.
     */
    site: string;

    /** Height, mm. */
    y: number;

    /**
     * Half breadth of the left lateral outline from the median plane, mm,
     * positive.
     *
     * @exclusiveMinimum 0
     */
    half: number;

    /** Forward place of the front profile on the median line, mm. */
    front: number;

    /** Forward place of the back profile on the median line, mm, behind `front`. */
    back: number;

    /**
     * Optional original symmetric local support box, calibration mm, owned
     * before its world placement. The front must equal back plus its full AP
     * depth and half must equal both lateral supports. Scalar admission and
     * actual native outlines consume these identical local values; they do not
     * recover depth by subtracting two rounded world positions.
     */
    sectionBox?: IAutoMovieViewSection.IBox;

    /**
     * What owns the section's fullness here. It is a taut-tape girth (mm)
     * solved on the site's box, or a sourced conic shoulder in `(0, 1)` without
     * a tape. `AutoMovieCoreViewSection.ELLIPSE` is the ellipse's shoulder.
     */
    fullness: IFullness;
  }

  /** A solved girth or a sourced shoulder, without derivatives. */
  export type IFullness =
    | Omit<IAutoMovieHumanSectionSiteGirth, "jet">
    | Omit<IAutoMovieHumanSectionSiteShoulder, "jet">;

  /** The `perineum` of `IAutoMovieHumanTrunkViews`. */
  export interface IPerineum {
    /** Height, mm. */
    y: number;

    /** Forward place, mm. */
    x: number;
  }

  /** One element of `backProfile` of `IAutoMovieHumanTrunkViews`. */
  export interface IBackProfileItem {
    /**
     * Anatomical measurement-site identity, shared by the source law and its
     * diagnostic rows.
     */
    site: string;
    /** Vertical station in the registered body frame, calibration millimetres. */
    y: number;
    /**
     * Posterior profile's forward coordinate in the body frame, calibration
     * millimetres.
     */
    back: number;
  }
}

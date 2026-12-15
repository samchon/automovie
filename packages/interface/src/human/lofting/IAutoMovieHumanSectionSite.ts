import type { IAutoMovieViewPart } from "../../construction/chart/IAutoMovieViewPart";
import type { IAutoMovieHumanSectionSiteGirth } from "./IAutoMovieHumanSectionSiteGirth";
import type { IAutoMovieHumanSectionSiteShoulder } from "./IAutoMovieHumanSectionSiteShoulder";

/** One site's knots. */
export interface IAutoMovieHumanSectionSite {
  /** The measurement site, such as `stylion` or `waist`, named in diagnostics. */
  site: string;

  /** Station along the part's axis, mm. */
  station: number;

  /**
   * The box's edges `[+u, +v, -u, -v]` as signed chart coordinates relative to
   * the axis, mm: the first two above zero, the last two below.
   */
  edges: [number, number, number, number];

  /**
   * A taut-tape girth (mm) solved on the site's box, or a sourced conic
   * shoulder in `(0, 1)`.
   */
  fullness: IAutoMovieHumanSectionSite.IFullness;

  /**
   * Optional four edge jets in the whole source's normalized parameter, each
   * with its edge value's units.
   */
  jets?: IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IKnot["jet"]>;
}

/** Variants of a site's fullness. */
export namespace IAutoMovieHumanSectionSite {
  /** A solved girth or a sourced shoulder. */
  export type IFullness =
    | IAutoMovieHumanSectionSiteGirth
    | IAutoMovieHumanSectionSiteShoulder;
}

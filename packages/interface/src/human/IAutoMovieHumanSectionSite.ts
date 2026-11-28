import type { IAutoMovieViewPart } from "../construction/IAutoMovieViewPart";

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
  fullness: IAutoMovieHumanSectionSite.Fullness;

  /**
   * Optional four edge jets in the whole source's normalized parameter, each
   * with its edge value's units.
   */
  jets?: IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IKnot["jet"]>;
}

export namespace IAutoMovieHumanSectionSite {
  export type Fullness = IGirth | IShoulder;

  export interface IGirth {
    type: "girth";
    girth: number;
    shoulder?: never;
    jet?: IAutoMovieViewPart.IKnot["jet"];
  }

  export interface IShoulder {
    type: "shoulder";
    shoulder: number;
    girth?: never;
    jet?: IAutoMovieViewPart.IKnot["jet"];
  }
}

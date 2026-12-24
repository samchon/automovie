import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStagingLayer } from "../IAutoMovieStagingLayer";

/**
 * Matter over the surface of a link, with numbers in place of names.
 *
 * Its depth at a second follows from the drawn surface, from what is laid down up to then and
 * from the solids that have passed. A picture works that out from the motion.
 */
export interface IAutoMovieStagedLayer extends Pick<
  IAutoMovieStagingLayer,
  "id" | "parts" | "material" | "repose"
> {
  /** Number of the body that bears it. */
  readonly body: number;

  /** Number of its link. */
  readonly link: number;

  /** What lies there from the begin. */
  readonly patches: readonly IAutoMovieStagedLayer.IPatch[];

  /** What is laid down within the motion. */
  readonly lays: readonly IAutoMovieStagedLayer.ILay[];

  /** The links whose solids take it off, or `null` for those of every other body. */
  readonly by: readonly IAutoMovieStagedLayer.ILink[] | null;

  /** What other layers state as taken from this one within the motion. */
  readonly given: readonly IAutoMovieStagedLayer.IAmount[];
}
export namespace IAutoMovieStagedLayer {
  /** A link of a body. */
  export interface ILink {
    /** Number of the body. */
    readonly body: number;

    /** Number of its link. */
    readonly link: number;
  }

  /** Matter that lies there from the begin. */
  export interface IPatch {
    /** Metres along the normal of the surface. */
    readonly depth: number;

    /** The round place in the axes of the link, or `null` for the whole surface. */
    readonly within: { readonly place: IAutoMovieVector3; readonly radius: number } | null;
  }

  /** Matter that comes or goes evenly over some seconds. */
  export interface IAmount {
    /** The seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /** Cubic metres within those seconds. */
    readonly volume: number;
  }

  /** Matter that is laid down. */
  export interface ILay extends IAmount {
    /** The link from which it comes. Both numbers are -1 for the world. */
    readonly from: IAutoMovieStagedLayer.ILink;

    /** The place in that link or in the world. */
    readonly place: IAutoMovieVector3;

    /** How wide it lands, metres. */
    readonly radius: number;
  }
}

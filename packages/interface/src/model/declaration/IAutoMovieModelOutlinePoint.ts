import type { IAutoMovieProfilePoint } from "../../geometry/primitive/IAutoMovieProfilePoint";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelEllipticArc } from "./IAutoMovieModelEllipticArc";

/**
 * One entry of a flat outline in the part's plane of X and Y: a corner, the
 * corners of an elliptic arc, or the X and Y of an anchor's origin read in the
 * part's frame.
 */
export type IAutoMovieModelOutlinePoint =
  | IAutoMovieProfilePoint
  | IAutoMovieModelEllipticArc
  | IAutoMovieModelAnchor;

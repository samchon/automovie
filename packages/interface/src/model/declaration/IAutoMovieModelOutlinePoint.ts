import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelBow } from "./IAutoMovieModelBow";
import type { IAutoMovieModelEllipticArc } from "./IAutoMovieModelEllipticArc";
import type { IAutoMovieModelOutlineMirror } from "./IAutoMovieModelOutlineMirror";

/**
 * One entry of a flat outline in the part's plane of X and Y: a corner, the
 * corners of an elliptic arc, those of a bowed way from the entry before it to the
 * entry after it, or the X and Y of an anchor's origin read in the part's frame.
 *
 * A mirror as the last entry stands for the other half of an outline.
 */
export type IAutoMovieModelOutlinePoint =
  | IAutoMovieVector2
  | IAutoMovieModelEllipticArc
  | IAutoMovieModelBow
  | IAutoMovieModelAnchor
  | IAutoMovieModelOutlineMirror;

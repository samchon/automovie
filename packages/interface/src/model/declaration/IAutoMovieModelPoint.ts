import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A point of a shape: stated in the part's frame, or the origin of an anchor on
 * another part, which the compiler reads in this part's frame.
 */
export type IAutoMovieModelPoint = IAutoMovieVector3 | IAutoMovieModelAnchor;

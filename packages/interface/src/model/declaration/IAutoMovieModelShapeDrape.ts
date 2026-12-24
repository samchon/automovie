import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A pad laid on the surface of a part and bent round it: a saddle's panel, a
 * blanket over a back. It is spanned across hollows.
 *
 * `plane` cuts the part. The pad starts where the direction `out` from the cut's
 * centre leaves it and covers `length` of the surface toward `toward`. The part
 * gives its place, so no connection places it.
 *
 * It publishes `segments` boxes of equal run from feature zero, with `+X` along
 * the run and `+Y` out of the part.
 *
 * Sample equal distances along the cut as in trimesh b185452cfbb1,
 * `trimesh/path/traversal.py` lines 250–307 and 353–410. A chord across a
 * corner can be shorter than its run. Centre a box on each chord, using the
 * box convention in `trimesh/creation.py` lines 777–839. The outward face
 * and the choice of local axes belong to this pad.
 */
export interface IAutoMovieModelShapeDrape {
  /** Discriminator. */
  type: "drape";

  /** The part it lies on. */
  round: string;

  /** A frame in the plane of the pad's middle, square to the frame's `+Y`. */
  plane: IAutoMovieModelAnchor;

  /** Direction from the cut's centre to the pad's start, along the model's axes. */
  out: IAutoMovieVector3;

  /**
   * The side it runs down, along the model's axes. One that does not tell the
   * two sides apart is told, and one of them is taken.
   */
  toward: IAutoMovieVector3;

  /**
   * Run over the part's surface, metres. Longer than once round it is told, and
   * the pad goes round once.
   *
   * @exclusiveMinimum 0
   */
  length: number;

  /**
   * Size across the plane, metres, half of it to either side.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Thickness out of the part, metres.
   *
   * @exclusiveMinimum 0
   */
  thickness: number;

  /**
   * Boxes along the run. Each publishes one numbered feature.
   *
   * @type uint32
   * @minimum 1
   */
  segments: number;
}

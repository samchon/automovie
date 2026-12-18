import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * A flexible bar as straight links on hinges, such as a vaulting pole that bows
 * between its planted end and the upper hand.
 *
 * The bar is a straight `strut` with flat ends and a stated thickness. It bends
 * from its first anchor over `length` and stays straight beyond. Its links are
 * published as `<part>-0`, `<part>-1` and so on from the first anchor, and the
 * last one, which has no hinge, stays with the model. The hinge `<id>1` joins
 * the first two links; each hinge carries the link before it and rides the next
 * hinge. A joint, site or line on the bar moves with the link it lies on, and a
 * `materialPart` that names the bar means that link.
 */
export interface IAutoMovieModelBend {
  /** What the hinges' ids start with, as `bend` gives `bend1`. */
  id: string;

  /** The `strut` that bends. */
  part: string;

  /**
   * Length that bends, metres from the first anchor, at most the bar's own.
   *
   * @exclusiveMinimum 0
   */
  length: number;

  /**
   * The direction it bends about, in the part's own axes, of any nonzero length
   * but not along the bar. A positive travel turns the first end right-handed
   * about it.
   */
  about: IAutoMovieVector3;

  /**
   * Least distance between the two ends of what bends, as a share of `length`,
   * when its ends are pressed together. The curvature it then has at its middle
   * limits every hinge, either way from rest.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  shortest: number;

  /**
   * Longest link, metres: what bends is halved while its links are longer.
   *
   * @exclusiveMinimum 0
   */
  longest: number;

  /**
   * Most times it is halved, which may leave longer links.
   *
   * @type uint32
   */
  halvings: number;
}

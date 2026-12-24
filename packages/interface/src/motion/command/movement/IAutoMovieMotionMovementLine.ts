import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * A strap, rope or cord drawn taut between things that move on their own: a
 * trace from a horse's collar to a cart's single tree, a driving line from the
 * bit through the terrets to the driver's hand, a tow rope, a lead, a seat belt
 * from its guide over the chest, through the tongue and over the lap.
 *
 * Without a `length` it is as long as its places need, so webbing pays out of its
 * reel as the tongue is drawn away and winds back as the tongue returns.
 *
 * It only shows where the things it runs between already are. It neither pulls
 * nor carries them.
 */
export interface IAutoMovieMotionMovementLine {
  /** The line. */
  readonly type: "line";

  /** The line's subject, unique in the scene. */
  readonly id: string;

  /**
   * The strap's radius, or half the thickness of flat webbing, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /**
   * Breadth of flat webbing, metres, more than its thickness; round when absent.
   * The webbing lies flat on each place, with its face along that place's +Y.
   *
   * @exclusiveMinimum 0
   */
  readonly width?: number;

  /**
   * The places it runs through in order, such as the sites of several entities
   * and a performer's hand. Only their positions are read, and their +Y as well
   * for flat webbing.
   *
   * @minItems 2
   */
  readonly through: readonly IAutoMovieMotionFrameTarget[];

  /**
   * The whole length from the first place, metres. What the places leave of it
   * hangs from the last. It ends at the last place when absent.
   *
   * @exclusiveMinimum 0
   */
  readonly length?: number;

  /**
   * Flat sRGB swatch; a mid grey when absent.
   *
   * @pattern ^#[0-9A-Fa-f]{6}$
   */
  readonly color?: string;
}

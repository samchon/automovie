import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * A round strap, rope or cord drawn taut between things that move on their
 * own: a trace from a horse's collar to a cart's single tree, a driving line
 * from the bit through the terrets to the driver's hand, a tow rope, a lead.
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
   * The strap's radius, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /**
   * The places it runs through in order, such as the sites of several entities
   * and a performer's hand. Only their positions are read.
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

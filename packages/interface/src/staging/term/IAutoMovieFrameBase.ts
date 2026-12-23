import type { IAutoMovieFrameBody } from "./IAutoMovieFrameBody";

/**
 * A frame where its body's base and additions place it, before anything is
 * corrected.
 *
 * It tells where the body would have been. Who aims at it is not led by how the
 * body answers, so one can miss what steps aside. A body without a base is read
 * on its way and at its rest values.
 */
export interface IAutoMovieFrameBase {
  /** The variant. */
  readonly type: "base";

  /** The frame. */
  readonly frame: IAutoMovieFrameBody;
}

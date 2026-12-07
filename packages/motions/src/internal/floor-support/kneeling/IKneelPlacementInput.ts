import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IKneelPlacementBody } from "./IKneelPlacementBody";

/*
 * Inputs of kneelPlace.
 */
/**
 * What the placement reads.
 */
export interface IKneelPlacementInput {
  /**
   * The performer.
   */
  body: IKneelPlacementBody;

  /**
   * The kneeling leg's standing hip joint, world metres.
   */
  hip: IAutoMovieVector3;

  /**
   * The planted front ankle, world metres.
   */
  front: IAutoMovieVector3;

  /**
   * The heading's unit direction.
   */
  forward: IAutoMovieVector3;

  /**
   * How far the reverse lunge's hip stands behind the front ankle, metres.
   */
  behind: number;

  /**
   * The kneeling hip joint's height, metres.
   */
  height: number;

  /**
   * The front hip joint less the kneeling one, world metres.
   */
  across: IAutoMovieVector3;

  /**
   * The floor point the knee comes down on, world metres; the reverse lunge's
   * when absent.
   */
  at?: IAutoMovieVector3;
}

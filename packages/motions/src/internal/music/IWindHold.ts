import type { AutoMovieHumanSide, IAutoMovieMotionFrameTargetProportional } from "@automovie/interface";

import type { IWindKey } from "./IWindKey";

/** How a wind instrument is held to the mouth. */
export interface IWindHold {
  /** The site at the lips. */
  readonly mouthpiece: string;

  /** The hand that carries the instrument. */
  readonly holder: AutoMovieHumanSide;

  /** Where the mouthpiece's +Y and +Z point, +Z the way the face looks, +Y to the crown and +X to the left. */
  readonly facing: IAutoMovieMotionFrameTargetProportional.IFacing;

  /** What each finger of the other hand presses, from the index on. */
  readonly keys?: readonly IWindKey[];

  /** The row of keys the other hand lies over on an instrument whose keys have no site of their own. */
  readonly over?: string;
}
